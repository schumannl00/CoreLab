import React from 'react'
import ReactDOM from 'react-dom/client'
import WorkTimeApp from '../apps/WorktimeApp.jsx'

import '../apps/Wiki.css'


const overviewRoot = document.getElementById('react-root');
if (overviewRoot) {
  ReactDOM.createRoot(overviewRoot).render(
    <React.StrictMode>
      <WorkTimeApp />
    </React.StrictMode>,
  )
}