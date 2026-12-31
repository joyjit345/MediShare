import { Link } from "react-router-dom";

export default function Brand({ to = "/" }) {
  return <Link className="ms-brand" to={to} aria-label="MediShare home">
    <span className="ms-mark" aria-hidden="true"><i/><i/></span>
    <span>MediShare</span>
  </Link>;
}
