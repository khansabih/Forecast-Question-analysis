// import { APITester } from "./APITester";
// import "./index.css";

// import logo from "./logo.svg";
// import reactLogo from "./react.svg";

// export function App() {
//   return (
//     <Box className="app">
//       <Box className="logo-container">
//         <img src={logo} alt="Bun Logo" className="logo bun-logo" />
//         <img src={reactLogo} alt="React Logo" className="logo react-logo" />
//       </Box>

//       <h1>Bun + React</h1>
//       <p>
//         Edit <code>src/App.tsx</code> and save to test HMR
//       </p>
//       <APITester />
//     </Box>
//   );
// }

// export default App;

import { Box } from "@mui/material";
import React, { useState } from "react";


type ForecastResult = {
  probabilityTrue: number;
  reasoning: string;
  keyDrivers: string[];
  caveats: string[];
};

function formatPercent(p: number | null): string {
  if (p == null || isNaN(p)) return "-";
  return `${Math.round(p * 100)}%`;
}

export function App() {
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState<ForecastResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);

    const trimmed = question.trim();
    if (trimmed.length < 10) {
      setError("Please enter a more detailed question.");
      return;
    }

    console.log("[client] Submitting question:", trimmed);
    setLoading(true);

    try {
      const res = await fetch("/api/forecast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: trimmed }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        console.error("[client] API error:", res.status, data);
        throw new Error(data.error || `Request failed with status ${res.status}`);
      }

      const data = (await res.json()) as ForecastResult;
      console.log("[client] Forecast result:", data);
      setResult(data);
    } catch (err: any) {
      console.error("[client] Request failed:", err);
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Box
      style={{
        width: "100%",
        minHeight: '100vh',
        display: "flex",
        justifyContent: "center",
        alignItems: "flex-start",
        background: "radial-gradient(circle at top, #0f172a, #020617)",
        color: "#e5e7eb",
        padding: "3rem 1.5rem",
        fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
        boxSizing: "border-box",
        margin: 0
      }}
    >
      <Box
        style={{
          width: "100%",
          maxWidth: "720px",
          backgroundColor: "rgba(15, 23, 42, 0.9)",
          borderRadius: "1.5rem",
          padding: "2rem 2.5rem",
          boxShadow: "0 24px 80px rgba(0,0,0,0.5)",
          border: "1px solid rgba(148, 163, 184, 0.25)",
        }}
      >
        <header style={{ marginBottom: "1.75rem" }}>
          <h1 style={{ fontSize: "1.9rem", fontWeight: 700, marginBottom: "0.4rem" }}>
            Forecast Question Analysis
          </h1>
          <p style={{ color: "#9ca3af", fontSize: "0.95rem" }}>
            Ask a true/false style question about a future event and get a likelihood estimate with a short analysis.
          </p>
        </header>

        <form onSubmit={handleSubmit} style={{ marginBottom: "1.5rem" }}>
          <label
            htmlFor="question"
            style={{
              display: "block",
              fontSize: "0.9rem",
              fontWeight: 500,
              marginBottom: "0.4rem",
            }}
          >
            Forecasting question
          </label>
          <textarea
            id="question"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={`e.g. "Will the U.S. military engage in armed conflict with Venezuela before November 30, 2025?"`}
            style={{
              width: "100%",
              minHeight: "110px",
              borderRadius: "0.9rem",
              padding: "0.9rem 1rem",
              border: "1px solid rgba(51, 65, 85, 0.9)",
              backgroundColor: "rgba(15, 23, 42, 0.9)",
              color: "#e5e7eb",
              resize: "vertical",
              fontSize: "0.95rem",
              outline: "none",
            }}
          />
          <Box
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginTop: "0.75rem",
              gap: "0.75rem",
              flexWrap: "wrap",
            }}
          >
            <small style={{ color: "#6b7280", fontSize: "0.8rem" }}>
              Keep it specific, time-bounded, and answerable as true/false.
            </small>
            <button
              type="submit"
              disabled={loading}
              style={{
                padding: "0.55rem 1.4rem",
                borderRadius: "999px",
                border: "none",
                cursor: loading ? "wait" : "pointer",
                fontWeight: 600,
                fontSize: "0.9rem",
                background:
                  "linear-gradient(135deg, rgb(250, 204, 21), rgb(251, 191, 36))",
                color: "#111827",
                opacity: loading ? 0.7 : 1,
                transition: "transform 0.1s ease, box-shadow 0.1s ease",
                boxShadow: loading
                  ? "none"
                  : "0 12px 24px rgba(250, 204, 21, 0.35)",
              }}
            >
              {loading ? "Analysing…" : "Analyse"}
            </button>
          </Box>
        </form>

        {error && (
          <Box
            style={{
              marginBottom: "1rem",
              padding: "0.8rem 1rem",
              borderRadius: "0.9rem",
              backgroundColor: "rgba(127, 29, 29, 0.8)",
              border: "1px solid rgba(248, 113, 113, 0.6)",
              fontSize: "0.85rem",
            }}
          >
            {error}
          </Box>
        )}

        {result && (
          <section
            style={{
              borderRadius: "1rem",
              border: "1px solid rgba(55, 65, 81, 0.9)",
              padding: "1.2rem 1.4rem",
              background:
                "radial-gradient(circle at top left, rgba(59,130,246,0.22), transparent)",
            }}
          >
            <Box
              style={{
                display: "flex",
                justifyContent: "space-between",
                marginBottom: "0.9rem",
                gap: "0.75rem",
                flexWrap: "wrap",
              }}
            >
              <Box>
                <h2
                  style={{
                    fontSize: "1rem",
                    fontWeight: 600,
                    marginBottom: "0.2rem",
                  }}
                >
                  Estimated likelihood (TRUE)
                </h2>
                <p style={{ color: "#9ca3af", fontSize: "0.85rem" }}>
                  This is a subjective probability, not financial or legal advice.
                </p>
              </Box>
              <Box
                style={{
                  fontSize: "1.6rem",
                  fontWeight: 700,
                  padding: "0.35rem 0.9rem",
                  borderRadius: "999px",
                  backgroundColor: "rgba(17, 24, 39, 0.85)",
                  border: "1px solid rgba(55, 65, 81, 0.9)",
                }}
              >
                {formatPercent(result.probabilityTrue)}
              </Box>
            </Box>

            <Box style={{ marginBottom: "0.9rem" }}>
              <h3
                style={{
                  fontSize: "0.95rem",
                  fontWeight: 600,
                  marginBottom: "0.25rem",
                }}
              >
                Reasoning
              </h3>
              <p style={{ fontSize: "0.9rem", color: "#e5e7eb", lineHeight: 1.55 }}>
                {result.reasoning}
              </p>
            </Box>

            {result.keyDrivers?.length > 0 && (
              <Box style={{ marginBottom: "0.8rem" }}>
                <h3
                  style={{
                    fontSize: "0.9rem",
                    fontWeight: 600,
                    marginBottom: "0.2rem",
                  }}
                >
                  Key drivers
                </h3>
                <ul style={{ paddingLeft: "1.1rem", fontSize: "0.85rem" }}>
                  {result.keyDrivers.map((item, idx) => (
                    <li key={idx} style={{ marginBottom: "0.15rem" }}>
                      {item}
                    </li>
                  ))}
                </ul>
              </Box>
            )}

            {result.caveats?.length > 0 && (
              <Box>
                <h3
                  style={{
                    fontSize: "0.9rem",
                    fontWeight: 600,
                    marginBottom: "0.2rem",
                  }}
                >
                  Caveats & uncertainties
                </h3>
                <ul style={{ paddingLeft: "1.1rem", fontSize: "0.85rem" }}>
                  {result.caveats.map((item, idx) => (
                    <li key={idx} style={{ marginBottom: "0.15rem" }}>
                      {item}
                    </li>
                  ))}
                </ul>
              </Box>
            )}
          </section>
        )}
      </Box>
    </Box>
  );
}

export default App;