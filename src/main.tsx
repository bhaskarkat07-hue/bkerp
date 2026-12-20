import React from 'react'
import { createRoot } from 'react-dom/client'
import 'bootstrap/dist/css/bootstrap.min.css'
import './styles/base.css'
import './styles/workspace.css'
import './styles/gold.css'
import { App } from './app/App'

createRoot(document.getElementById('root')!).render(<App />)
