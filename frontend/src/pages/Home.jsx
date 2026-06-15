import { useEffect, useState } from "react";
import client from "../api/client";

export default function Home() {
  const [status, setStatus] = useState("checking...");

  useEffect(() => {
    client
      .get("/health")
      .then((r) => setStatus(r.data.status))
      .catch(() => setStatus("backend unreachable"));
  }, []);

  return (
    <div>
      <h1 className="text-2xl font-bold">Full-stack boilerplate</h1>
      <p className="mt-2 text-gray-600">
        React + Vite + Tailwind &nbsp;•&nbsp; FastAPI + PostgreSQL
      </p>
      <p className="mt-4 text-sm">
        Backend health:{" "}
        <span className="font-mono font-semibold">{status}</span>
      </p>
    </div>
  );
}
