import React from 'react'
import ReactDOM from 'react-dom/client'
 
import Calendar from '../apps/Calendar.jsx'
import '../apps/Wiki.css'


const plannerRoot = document.getElementById('react-root-planner');
if (plannerRoot) {
  ReactDOM.createRoot(plannerRoot).render(
    <React.StrictMode>
      <Calendar />
    </React.StrictMode>,
  )
}