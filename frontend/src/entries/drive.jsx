
import React from 'react'
import ReactDOM from 'react-dom/client'

import '../apps/Wiki.css'
import DocumentStore from '../apps/DocumentStore.jsx'
import axios from 'axios';
axios.defaults.xsrfCookieName = 'csrftoken';
axios.defaults.xsrfHeaderName = 'X-CSRFToken';


const docRoot = document.getElementById('react-root-drive')
console.log("Drive entry loaded!")
if (docRoot) {
  ReactDOM.createRoot(docRoot).render(
  <React.StrictMode> 
    <DocumentStore />
    </React.StrictMode >
  )
}