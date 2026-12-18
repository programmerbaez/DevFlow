use crate::{
    database::Database,
    errors::{AppError, AppResult},
};
use rusqlite::OptionalExtension;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

const ENGINE: &str = "static-tree-v1";

#[derive(Serialize, Deserialize)]
struct Graph {
    project: String,
    revision: String,
    engine: String,
    providers: Vec<Provider>,
    nodes: Vec<Node>,
    edges: Vec<Edge>,
    unavailable_relations: Vec<String>,
}

#[derive(Serialize, Deserialize)]
struct Provider {
    id: String,
    available: bool,
    metadata: String,
}

#[derive(Serialize, Deserialize)]
struct Node {
    id: String,
    label: String,
    kind: String,
}

#[derive(Serialize, Deserialize)]
struct Edge {
    from: String,
    to: String,
    relation: String,
}

fn mermaid_label(value: &str) -> String {
    value
        .replace('&', "&amp;")
        .replace('"', "#quot;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('\r', " ")
        .replace('\n', " ")
}

fn render_mermaid(graph: &Graph) -> String {
    let ids: HashMap<&str, String> = graph
        .nodes
        .iter()
        .enumerate()
        .map(|(index, node)| (node.id.as_str(), format!("node{index}")))
        .collect();
    let mut output = String::from("graph TD\n");
    for (index, node) in graph.nodes.iter().enumerate() {
        output.push_str(&format!(
            "  node{index}[\"{}\"]\n",
            mermaid_label(&node.label)
        ));
    }
    for edge in &graph.edges {
        if let (Some(from), Some(to)) = (ids.get(edge.from.as_str()), ids.get(edge.to.as_str())) {
            output.push_str(&format!(
                "  {from} -->|{}| {to}\n",
                mermaid_label(&edge.relation)
            ));
        }
    }
    output
}

fn load(db: &Database, project: &str) -> AppResult<(Graph, String)> {
    crate::wiki::scope_project(db, project)?;
    let payload = db
        .with_connection(|connection| {
            Ok(connection
                .query_row(
                    "SELECT payload FROM wiki_generations WHERE project_id=?1 AND active=1",
                    [project],
                    |row| row.get::<_, String>(0),
                )
                .optional()?)
        })?
        .ok_or_else(|| AppError::new("architecture", "Primero genera la Wiki del proyecto."))?;

    let wiki: crate::wiki::Generation = serde_json::from_str(&payload)
        .map_err(|_| AppError::new("architecture", "Wiki almacenada inválida."))?;
    if let Some(cached) = db.with_connection(|connection| {
        Ok(connection
            .query_row(
                "SELECT json_payload,mermaid FROM architecture_generations
                 WHERE project_id=?1 AND revision=?2 AND engine=?3",
                rusqlite::params![project, wiki.revision, ENGINE],
                |row| Ok((row.get::<_, String>(0)?, row.get::<_, String>(1)?)),
            )
            .optional()?)
    })? {
        let graph = serde_json::from_str(&cached.0)
            .map_err(|_| AppError::new("architecture", "Arquitectura almacenada inválida."))?;
        return Ok((graph, cached.1));
    }

    let mut nodes = vec![Node {
        id: "project".into(),
        label: project.into(),
        kind: "project".into(),
    }];
    let mut edges = Vec::new();
    let mut directories = HashMap::<String, String>::new();
    for file in wiki.tree {
        let mut parent_id = "project".to_owned();
        let mut parent_path = String::new();
        let parts: Vec<&str> = file.path.split('/').collect();
        for part in parts.iter().take(parts.len().saturating_sub(1)) {
            if !parent_path.is_empty() {
                parent_path.push('/');
            }
            parent_path.push_str(part);
            let directory_id = format!("directory:{parent_path}");
            if !directories.contains_key(&parent_path) {
                nodes.push(Node {
                    id: directory_id.clone(),
                    label: (*part).into(),
                    kind: "directory".into(),
                });
                directories.insert(parent_path.clone(), directory_id.clone());
            }
            let current_id = directories.get(&parent_path).unwrap().clone();
            edges.push(Edge {
                from: current_id.clone(),
                to: parent_id,
                relation: "directory-in-project".into(),
            });
            parent_id = current_id;
        }

        let file_id = format!("file:{}", file.path);
        nodes.push(Node {
            id: file_id.clone(),
            label: file.path.clone(),
            kind: "file".into(),
        });
        let language = file.language.clone();
        nodes.push(Node {
            id: format!("language:{}:{}", file.path, language),
            label: language.clone(),
            kind: "language".into(),
        });
        edges.push(Edge {
            from: file_id.clone(),
            to: parent_id,
            relation: "file-in-directory".into(),
        });
        edges.push(Edge {
            from: format!("language:{}:{}", file.path, language),
            to: file_id.clone(),
            relation: "language-of-file".into(),
        });
        for (index, symbol) in file.symbols.into_iter().enumerate() {
            let symbol_id = format!("symbol:{}:{index}", file.path);
            nodes.push(Node {
                id: symbol_id.clone(),
                label: format!("{} {}", symbol.kind, symbol.name),
                kind: "symbol".into(),
            });
            edges.push(Edge {
                from: symbol_id,
                to: file_id.clone(),
                relation: "symbol-in-file".into(),
            });
        }
    }

    let graph = Graph {
        project: project.into(),
        revision: wiki.revision,
        engine: ENGINE.into(),
        providers: vec![
            Provider {
                id: "local-static-analyzer".into(),
                available: true,
                metadata: "Offline; uses persisted Wiki tree".into(),
            },
            Provider {
                id: "DeepWiki-Open".into(),
                available: false,
                metadata: "Self-host required; no supported API".into(),
            },
            Provider {
                id: "GitDiagram".into(),
                available: false,
                metadata: "MCP client not integrated; no network request".into(),
            },
        ],
        nodes,
        edges,
        unavailable_relations: vec![
            "imports".into(),
            "calls".into(),
            "API endpoints".into(),
            "database data flows".into(),
        ],
    };
    let mermaid = render_mermaid(&graph);
    let json = serde_json::to_string(&graph)
        .map_err(|error| AppError::new("architecture", &error.to_string()))?;
    db.with_connection(|connection| {
        connection.execute(
            "INSERT OR IGNORE INTO architecture_generations
             (project_id,revision,engine,json_payload,mermaid) VALUES(?1,?2,?3,?4,?5)",
            rusqlite::params![project, graph.revision, ENGINE, json, mermaid],
        )?;
        Ok(())
    })?;
    Ok((graph, mermaid))
}

#[tauri::command]
pub fn architecture_get(
    db: tauri::State<'_, Database>,
    project: String,
) -> AppResult<serde_json::Value> {
    let (graph, mermaid) = load(db.inner(), &project)?;
    Ok(serde_json::json!({ "graph": graph, "mermaid": mermaid }))
}

#[tauri::command]
pub fn architecture_generate(
    db: tauri::State<'_, Database>,
    project: String,
) -> AppResult<serde_json::Value> {
    architecture_get(db, project)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn mermaid_uses_safe_identifiers_and_escapes_untrusted_labels() {
        let graph = Graph {
            project: "p".into(),
            revision: "sha".into(),
            engine: ENGINE.into(),
            providers: vec![],
            nodes: vec![Node {
                id: "file:src/evil".into(),
                label: "name\"]\n click".into(),
                kind: "file".into(),
            }],
            edges: vec![],
            unavailable_relations: vec![],
        };
        let mermaid = render_mermaid(&graph);
        assert!(mermaid.starts_with("graph TD\n  node0[\""));
        assert!(!mermaid.contains("\n click"));
        assert!(mermaid.contains("#quot;"));
    }
}
