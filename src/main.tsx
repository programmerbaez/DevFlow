import React from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import { App } from './app/App';
import './styles/global.css';
const root = document.getElementById('root');
if (!root) throw new Error('No se encontró la raíz de la interfaz');
createRoot(root).render(<React.StrictMode><HashRouter><App /></HashRouter></React.StrictMode>);
