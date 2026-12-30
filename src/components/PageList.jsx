import { Link } from '../nav/NavContext.jsx';
import './pageList.css';

/* A short list of saved or recently viewed pages. `label` comes from usePageLabels(). */
export default function PageList({ keys, label, onRemove }) {
  return (
    <ul className="pl">
      {keys.map((key) => {
        const p = label(key);
        return (
          <li key={key}>
            <Link ep={p.ep} item={p.item}>
              <span aria-hidden="true">{p.icon}</span>
              <b>{p.title}</b>
              {p.where && <small>{p.where}</small>}
            </Link>
            {onRemove && <button type="button" onClick={() => onRemove(key)} aria-label={`Remove ${p.title} from saved`}>✕</button>}
          </li>
        );
      })}
    </ul>
  );
}
