import { createRoot } from 'react-dom/client';
import AdminApp from './admin/AdminApp';
import './index.css';

const root = document.getElementById('root');
if (!root) throw new Error('Admin root element is missing.');
createRoot(root).render(<AdminApp />);
