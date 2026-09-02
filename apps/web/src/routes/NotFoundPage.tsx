import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-2">
      <h1 className="text-xl font-semibold">Pagina niet gevonden</h1>
      <Link to="/" className="text-primary underline">
        Terug naar start
      </Link>
    </div>
  );
}
