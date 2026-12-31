import { Link } from "react-router-dom";

export function NotFound({ what, back }: { what: string; back: string }) {
  return (
    <div className="panel empty">
      <p>{what} was not found. It may have been deleted.</p>
      <Link className="btn" to={back}>
        Go back to the list
      </Link>
    </div>
  );
}
