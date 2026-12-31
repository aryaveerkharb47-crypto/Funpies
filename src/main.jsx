import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import '@fontsource-variable/outfit';
import '@fontsource-variable/dm-sans';
import '@fontsource-variable/bodoni-moda';
import './styles.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <BrowserRouter><MotionConfig reducedMotion="user"><App /></MotionConfig></BrowserRouter>,
);
