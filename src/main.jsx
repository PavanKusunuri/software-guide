import { createRoot } from 'react-dom/client';
import App from './App.jsx';
// All CSS loads up front, in this order: pages rely on it, and styles.css must
// come last. Only the page scripts are loaded on demand.
import './booking/booking.css';
import './uber/uber.css';
import './youtube/youtube.css';
import './instagram/instagram.css';
import './playbook/playbook.css';
import './aws/aws.css';
import './arch/arch.css';
import './patterns/patterns.css';
import './security/security.css';
import './styles.css';

createRoot(document.getElementById('root')).render(<App />);
