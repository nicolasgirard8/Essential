import '../../src/ui/panel.css';
import './style.css';
import { mountPanel } from '../../src/ui/panel';

mountPanel(document.getElementById('panel')!, { expandAll: true });
