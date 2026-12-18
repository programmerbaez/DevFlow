use tree_sitter::{Language, Parser};

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct WikiSymbol {
    pub name: String,
    pub kind: String,
    pub line: usize,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct WikiParseResult {
    pub language: String,
    pub symbols: Vec<WikiSymbol>,
    pub limitation: Option<String>,
}

fn grammar(path: &str) -> Option<(&'static str, Language)> {
    let ext = path.rsplit('.').next()?.to_ascii_lowercase();
    Some(match ext.as_str() {
        "rs" => ("Rust", tree_sitter_rust::LANGUAGE.into()),
        "js" | "jsx" | "mjs" | "cjs" => ("JavaScript", tree_sitter_javascript::LANGUAGE.into()),
        "ts" => ("TypeScript", tree_sitter_typescript::LANGUAGE_TYPESCRIPT.into()),
        "tsx" => ("TSX", tree_sitter_typescript::LANGUAGE_TSX.into()),
        "php" => ("PHP", tree_sitter_php::LANGUAGE_PHP.into()),
        "py" => ("Python", tree_sitter_python::LANGUAGE.into()),
        "swift" => ("Swift", tree_sitter_swift::LANGUAGE.into()),
        "sql" => ("SQL", tree_sitter_sequel::LANGUAGE.into()),
        _ => return None,
    })
}

pub fn analyze(relative_path: &str, source_text: &str) -> WikiParseResult {
    let Some((language, grammar)) = grammar(relative_path) else {
        return WikiParseResult { language: "Unknown".into(), symbols: Vec::new(), limitation: Some("Unsupported language; structural analysis unavailable".into()) };
    };
    let mut parser = Parser::new();
    if parser.set_language(&grammar).is_err() {
        return WikiParseResult { language: language.into(), symbols: Vec::new(), limitation: Some("Grammar ABI incompatible; structural analysis unavailable".into()) };
    }
    let Some(tree) = parser.parse(source_text, None) else {
        return WikiParseResult { language: language.into(), symbols: Vec::new(), limitation: Some("Parser did not produce a syntax tree".into()) };
    };
    let mut symbols = Vec::new();
    let mut stack = vec![tree.root_node()];
    while let Some(node) = stack.pop() {
        let kind = node.kind();
        if matches!(kind, "function_item" | "function_declaration" | "function_definition" | "method_declaration" | "class_declaration" | "struct_item" | "enum_item" | "interface_declaration" | "type_alias_declaration") {
            if let Some(name_node) = node.child_by_field_name("name") {
                if let Ok(name) = name_node.utf8_text(source_text.as_bytes()) {
                    symbols.push(WikiSymbol { name: name.to_string(), kind: kind.to_string(), line: node.start_position().row + 1 });
                }
            }
        }
        for i in (0..node.child_count()).rev() {
            if let Some(child) = node.child(i) { stack.push(child); }
        }
    }
    symbols.sort_by(|a, b| (a.line, &a.name, &a.kind).cmp(&(b.line, &b.name, &b.kind)));
    WikiParseResult { language: language.into(), symbols, limitation: tree.root_node().has_error().then(|| "Syntax errors may reduce detected symbols".into()) }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn detects_functions_deterministically() {
        let result = analyze("src/main.rs", "fn hello() {}");
        assert_eq!(result.language, "Rust");
        assert_eq!(result.symbols[0].name, "hello");
    }
}
