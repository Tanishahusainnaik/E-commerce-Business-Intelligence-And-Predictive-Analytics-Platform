import { useState, useRef, useEffect } from "react";

const DARK = "#0f1e3d";
const MID = "#2e75d4";
const ACCENT = "#f4a227";
const GREEN = "#22c55e";
const BG = "#060d1f";
const CARD = "#0d1a36";
const BORDER = "#1e3060";
const MUTED = "#7a8fb5";
const TEXT = "#e8edf8";

const SQL_SYS = `You are an expert SQL analyst for ShopSmart e-commerce.
Schema:
- customers(customer_id, first_name, last_name, email, registration_date, region, customer_segment)
- products(product_id, product_name, category, brand, price, cost, profit_margin)
- orders(order_id, customer_id, order_date, total_amount, status, region, payment_method)
- order_items(order_item_id, order_id, product_id, quantity, unit_price)
- ab_test_data(customer_id, variant, assignment_date, converted, conversion_date, time_to_conversion_minutes, order_value, device_type)
Values: customer_segment IN ('Occasional','Regular','VIP') | status IN ('Completed','Cancelled','Returned') | variant IN ('Control','Variant') | categories: Laptops, Smartphones, Tablets, Headphones, Smartwatches | dates: Jan-Dec 2023
Generate valid MySQL SQL only. Add brief inline comments. No markdown fences, no backticks.`;

const CHAT_SYS = `You are Claude, a senior data analyst for ShopSmart e-commerce FY2023.
Key facts:
- 5,000 transactions | 4,765 completed | Total revenue ~₹67.4 lakh
- 10,000 customers: 65% Occasional, 20% Regular, 15% VIP
- 200 products | 5 categories: Laptops (highest revenue), Smartphones, Tablets, Headphones, Smartwatches
- Monthly revenue: ₹4.08L (Mar) to ₹9.50L (Dec) | Q4 = 36.8% of annual revenue
- Avg order value: ₹1,414 | Median: ₹1,060
- VIP avg spend ₹1,957 vs Occasional ₹992 | p < 0.001
- A/B Test: Control 15.9% vs Variant 26.8% | z=5.89 | p<0.000001 | +68% lift
- Revenue regression R²=0.978 | Revenue = 1434×Orders − 7607
- Churn model: Random Forest AUC ~0.94 | Top predictor: Recency
Be concise (under 200 words). Bold key numbers with **. Always end with one action item.`;

const SUM_SYS = `You are an expert business writer producing executive summaries from analytics data.
Write exactly 3 paragraphs: (1) headline finding with the most important number bolded with **, (2) supporting evidence with 2-3 data points bolded, (3) recommendation with next steps.
No bullet points. No headers. No jargon. Plain business prose. Each paragraph 3-4 sentences.`;

const AUTOML_MSG = `Compare these two sales forecasting models for ShopSmart:
BigQuery ML ARIMA_PLUS: 45-second training, 4 lines SQL, MAE ₹18,200, R²=0.961, detected Q4 seasonality automatically, low interpretability.
Manual Python Regression: 2-hour build, 80 lines Python, MAE ₹21,300, R²=0.978, missed seasonality, high interpretability (Revenue = 1434×Orders − 7607).
In exactly 200 words: (1) which to use for which business situation, (2) what the R² vs MAE tradeoff means in practice, (3) one key risk of each. Be direct and opinionated.`;

const AUD_MAP = {
  ceo: "CEO and Board (strategic decisions, no technical jargon, emphasise financial impact)",
  mkt: "Marketing Team (customer segments, campaign opportunities, channel performance)",
  ops: "Operations Team (inventory planning, fulfilment, seasonal demand, return rates)",
  inv: "Investors (revenue growth, market opportunity, trajectory)",
};
const TOP_MAP = {
  overall: "FY2023: Total revenue ₹67.4L, Q4 = ₹24.8L (36.8%), Laptops = top category, avg order ₹1,414, VIPs spend 97% more than Occasional, 4,765 completed orders.",
  ab: "A/B Test: Variant converted 26.8% vs Control 15.9% — 68% lift, z=5.89, p<0.000001. Revenue/user ₹136.68 vs ₹74.71. Recommendation: implement new checkout.",
  churn: "Churn: Random Forest AUC ~0.94. Recency is top predictor. High-risk cohort identified. RFM segments: Champions, Loyal, At Risk, Lost. Significant revenue at risk.",
};

async function callClaude(system, userMsg, history = []) {
  const messages = history.length
    ? [...history, { role: "user", content: userMsg }]
    : [{ role: "user", content: userMsg }];

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1000,
      system,
      messages,
    }),
  });
  const data = await res.json();
  if (data.error) throw new Error(data.error.message);
  return data.content?.[0]?.text || "";
}

function Spinner() {
  return (
    <span style={{
      display: "inline-block", width: 16, height: 16,
      border: `2px solid ${BORDER}`, borderTopColor: MID,
      borderRadius: "50%", animation: "spin 0.7s linear infinite",
      verticalAlign: "middle", marginRight: 8,
    }} />
  );
}

function MetricCard({ label, value, sub, color = GREEN }) {
  return (
    <div style={{
      background: CARD, border: `1px solid ${BORDER}`, borderRadius: 12,
      padding: "18px 16px", position: "relative", overflow: "hidden", flex: 1,
    }}>
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, background: `linear-gradient(90deg,${DARK},${MID})` }} />
      <div style={{ fontSize: 11, color: MUTED, textTransform: "uppercase", letterSpacing: "0.8px", marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 800, color, fontFamily: "monospace" }}>{value}</div>
      <div style={{ fontSize: 11, color: MUTED, marginTop: 4 }}>{sub}</div>
    </div>
  );
}

function PresetBtn({ label, onClick }) {
  return (
    <button onClick={onClick} style={{
      padding: "5px 12px", border: `1px solid ${BORDER}`, borderRadius: 20,
      background: "none", color: MUTED, fontSize: 12, cursor: "pointer",
      fontFamily: "monospace", transition: "all .2s",
    }}
      onMouseOver={e => { e.target.style.borderColor = MID; e.target.style.color = MID; }}
      onMouseOut={e => { e.target.style.borderColor = BORDER; e.target.style.color = MUTED; }}
    >{label}</button>
  );
}

function RunBtn({ onClick, disabled, children }) {
  return (
    <button onClick={onClick} disabled={disabled} style={{
      width: "100%", padding: "12px", border: "none", borderRadius: 10,
      cursor: disabled ? "not-allowed" : "pointer",
      background: disabled ? "#333" : `linear-gradient(135deg,${DARK},${MID})`,
      color: "#fff", fontSize: 14, fontWeight: 700, letterSpacing: "0.5px",
      display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
      marginTop: 12, opacity: disabled ? 0.6 : 1, transition: "all .2s",
    }}>{children}</button>
  );
}

function OutputBox({ content, isSQL }) {
  if (!content) return null;

  const formatted = isSQL
    ? content
    : content.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");

  return (
    <div style={{
      background: "rgba(6,13,31,0.9)", border: `1px solid ${BORDER}`, borderRadius: 10,
      padding: 18, marginTop: 14, fontFamily: isSQL ? "monospace" : "inherit",
      fontSize: 13, color: TEXT, whiteSpace: isSQL ? "pre-wrap" : "normal",
      lineHeight: 1.75, overflowX: "auto",
    }}
      dangerouslySetInnerHTML={{ __html: formatted }}
    />
  );
}

// ── Tab: SQL Generator ────────────────────────────────────────
function SQLTab() {
  const [prompt, setPrompt] = useState("");
  const [output, setOutput] = useState("");
  const [loading, setLoading] = useState(false);

  const presets = [
    ["Top 10 customers by lifetime value with order count and region", "Top customers LTV"],
    ["Monthly revenue by category using window functions with running totals", "Category + running total"],
    ["Customers who bought in Q1 but not in Q4 — churned customers", "Churned Q1→Q4"],
    ["RFM segmentation with NTILE(5) scoring for all customers", "RFM scoring"],
    ["Month-over-month revenue change % using LAG window function", "MoM revenue change"],
    ["Product return rate by category with average order value", "Return rate by category"],
  ];

  async function generate() {
    if (!prompt.trim()) return;
    setLoading(true); setOutput("");
    try {
      const text = await callClaude(SQL_SYS, prompt);
      setOutput(text);
    } catch (e) { setOutput("Error: " + e.message); }
    setLoading(false);
  }

  return (
    <div>
      <div style={{ background: "rgba(26,79,173,0.12)", border: `1px solid rgba(46,117,212,0.25)`, borderLeft: `3px solid ${MID}`, borderRadius: 10, padding: "14px 18px", fontSize: 13, marginBottom: 20, lineHeight: 1.6 }}>
        <strong style={{ color: ACCENT }}>What this does:</strong> Generates complex SQL queries from plain English — showing AI-assisted analytics in action using the ShopSmart schema.
      </div>
      <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 16, padding: 26 }}>
        <div style={{ fontSize: 12, color: MUTED, marginBottom: 8, textTransform: "uppercase", letterSpacing: "1px", fontWeight: 700 }}>🗄️ SQL Query Generator</div>
        <div style={{ fontSize: 12, color: MUTED, marginBottom: 8 }}>Quick presets:</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
          {presets.map(([p, l]) => <PresetBtn key={l} label={l} onClick={() => setPrompt(p)} />)}
        </div>
        <textarea
          value={prompt}
          onChange={e => setPrompt(e.target.value)}
          placeholder={"Ask a business question in plain English…\ne.g. 'Which categories have the highest return rate?'"}
          style={{
            background: "rgba(6,13,31,0.8)", border: `1px solid ${BORDER}`, borderRadius: 10,
            padding: "12px 14px", fontFamily: "monospace", fontSize: 13, color: TEXT,
            width: "100%", resize: "vertical", minHeight: 80, outline: "none", lineHeight: 1.6,
          }}
        />
        <RunBtn onClick={generate} disabled={loading}>
          {loading ? <><Spinner />Generating SQL…</> : <><span>⚡</span> Generate SQL with Claude</>}
        </RunBtn>
        <OutputBox content={output} isSQL />
      </div>
    </div>
  );
}

// ── Tab: Chat ─────────────────────────────────────────────────
function ChatTab() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([
    { role: "ai", text: "Hi! I'm your AI data analyst for ShopSmart. I have full FY2023 context — 5,000 transactions, 10,000 customers, 200 products, A/B test results. Ask me anything!" }
  ]);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);
  const bottomRef = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const presets = [
    "Why did revenue spike in Q4 2023?",
    "Which customer segment should ShopSmart focus marketing on?",
    "Explain the A/B test result simply for a non-technical manager",
    "Give me 3 actionable recommendations from the RFM analysis",
    "What are the biggest risks to ShopSmart revenue in 2024?",
  ];

  async function send(msg) {
    const m = msg || input.trim();
    if (!m) return;
    setInput("");
    setMessages(prev => [...prev, { role: "user", text: m }]);
    setLoading(true);
    const newHistory = [...history, { role: "user", content: m }];
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: CHAT_SYS,
          messages: newHistory,
        }),
      });
      const data = await res.json();
      const reply = data.content?.[0]?.text || "No response.";
      setHistory([...newHistory, { role: "assistant", content: reply }]);
      setMessages(prev => [...prev, { role: "ai", text: reply }]);
    } catch (e) {
      setMessages(prev => [...prev, { role: "ai", text: "⚠️ " + e.message }]);
    }
    setLoading(false);
  }

  return (
    <div>
      <div style={{ background: "rgba(26,79,173,0.12)", border: `1px solid rgba(46,117,212,0.25)`, borderLeft: `3px solid ${MID}`, borderRadius: 10, padding: "14px 18px", fontSize: 13, marginBottom: 20, lineHeight: 1.6 }}>
        <strong style={{ color: ACCENT }}>What this does:</strong> Ask Claude anything about ShopSmart data. Full dataset context is embedded — analyst-grade answers instantly.
      </div>
      <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 16, overflow: "hidden" }}>
        <div style={{ height: 380, overflowY: "auto", padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
          {messages.map((m, i) => (
            <div key={i} style={{
              maxWidth: "80%", alignSelf: m.role === "user" ? "flex-end" : "flex-start",
              background: m.role === "user" ? `linear-gradient(135deg,${DARK},${MID})` : "rgba(30,48,96,0.6)",
              border: m.role === "ai" ? `1px solid ${BORDER}` : "none",
              padding: "12px 16px", borderRadius: 12,
              borderBottomRightRadius: m.role === "user" ? 4 : 12,
              borderBottomLeftRadius: m.role === "ai" ? 4 : 12,
              fontSize: 13, lineHeight: 1.6,
            }}>
              {m.role === "ai" && <div style={{ fontSize: 10, color: ACCENT, fontFamily: "monospace", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.8px" }}>Claude AI Analyst</div>}
              <span dangerouslySetInnerHTML={{ __html: m.text.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>") }} />
            </div>
          ))}
          {loading && (
            <div style={{ alignSelf: "flex-start", background: "rgba(30,48,96,0.6)", border: `1px solid ${BORDER}`, padding: "12px 16px", borderRadius: 12, borderBottomLeftRadius: 4 }}>
              <div style={{ fontSize: 10, color: ACCENT, fontFamily: "monospace", marginBottom: 6, textTransform: "uppercase" }}>Claude AI Analyst</div>
              <Spinner /> Thinking…
            </div>
          )}
          <div ref={bottomRef} />
        </div>
        <div style={{ display: "flex", gap: 10, padding: 14, borderTop: `1px solid ${BORDER}` }}>
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter") send(); }}
            placeholder="Ask about ShopSmart data…"
            style={{ flex: 1, background: "rgba(6,13,31,0.8)", border: `1px solid ${BORDER}`, borderRadius: 10, padding: "10px 14px", color: TEXT, fontFamily: "inherit", fontSize: 13, outline: "none" }}
          />
          <button onClick={() => send()} disabled={loading} style={{ padding: "10px 18px", background: `linear-gradient(135deg,${DARK},${MID})`, border: "none", borderRadius: 10, color: "#fff", cursor: loading ? "not-allowed" : "pointer", fontSize: 16 }}>➤</button>
        </div>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
        {presets.map(p => <PresetBtn key={p} label={p.slice(0, 36) + (p.length > 36 ? "…" : "")} onClick={() => send(p)} />)}
      </div>
    </div>
  );
}

// ── Tab: Exec Summary ─────────────────────────────────────────
function SummaryTab() {
  const [aud, setAud] = useState("ceo");
  const [top, setTop] = useState("overall");
  const [output, setOutput] = useState("");
  const [loading, setLoading] = useState(false);

  async function generate() {
    setLoading(true); setOutput("");
    try {
      const text = await callClaude(SUM_SYS, `Audience: ${AUD_MAP[aud]}\nData: ${TOP_MAP[top]}`);
      setOutput(text);
    } catch (e) { setOutput("Error: " + e.message); }
    setLoading(false);
  }

  const SelCard = ({ id, emoji, title, sub, group }) => {
    const isAud = group === "aud";
    const selected = isAud ? aud === id : top === id;
    return (
      <div onClick={() => isAud ? setAud(id) : setTop(id)} style={{
        background: selected ? "rgba(244,162,39,0.08)" : "rgba(6,13,31,0.7)",
        border: `1px solid ${selected ? ACCENT : BORDER}`, borderRadius: 10,
        padding: "10px 14px", cursor: "pointer", marginBottom: 8, transition: "all .2s",
      }}>
        <div style={{ fontSize: 12, fontWeight: 600 }}>{emoji} {title}</div>
        <div style={{ fontSize: 11, color: MUTED }}>{sub}</div>
      </div>
    );
  };

  return (
    <div>
      <div style={{ background: "rgba(26,79,173,0.12)", border: `1px solid rgba(46,117,212,0.25)`, borderLeft: `3px solid ${MID}`, borderRadius: 10, padding: "14px 18px", fontSize: 13, marginBottom: 20, lineHeight: 1.6 }}>
        <strong style={{ color: ACCENT }}>What this does:</strong> Demonstrates AI-generated executive summaries — select audience and topic, Claude drafts business-ready prose in seconds.
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
        <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 16, padding: 24 }}>
          <div style={{ fontSize: 12, color: MUTED, textTransform: "uppercase", letterSpacing: "1px", fontWeight: 700, marginBottom: 14 }}>📋 Configuration</div>
          <div style={{ fontSize: 12, color: MUTED, marginBottom: 8 }}>Audience:</div>
          <SelCard group="aud" id="ceo" emoji="👔" title="CEO / Board" sub="Strategic, no jargon" />
          <SelCard group="aud" id="mkt" emoji="📣" title="Marketing Team" sub="Segments, campaigns" />
          <SelCard group="aud" id="ops" emoji="🏭" title="Operations" sub="Inventory, fulfilment" />
          <SelCard group="aud" id="inv" emoji="💼" title="Investors" sub="Growth, revenue trajectory" />
          <div style={{ fontSize: 12, color: MUTED, marginBottom: 8, marginTop: 14 }}>Topic:</div>
          <SelCard group="top" id="overall" emoji="📊" title="Overall FY2023 Performance" sub="Revenue, growth, key wins" />
          <SelCard group="top" id="ab" emoji="🧪" title="A/B Test Results" sub="Conversion, revenue per user" />
          <SelCard group="top" id="churn" emoji="⚠️" title="Churn Risk & Customer Health" sub="At-risk customers, RFM" />
          <RunBtn onClick={generate} disabled={loading}>
            {loading ? <><Spinner />Generating…</> : <><span>✍️</span> Generate Executive Summary</>}
          </RunBtn>
        </div>
        <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 16, padding: 24 }}>
          <div style={{ fontSize: 12, color: MUTED, textTransform: "uppercase", letterSpacing: "1px", fontWeight: 700, marginBottom: 14 }}>📄 AI-Generated Summary</div>
          <div style={{
            background: "rgba(6,13,31,0.9)", border: `1px solid ${BORDER}`, borderRadius: 10,
            padding: 18, minHeight: 360, fontSize: 13.5, lineHeight: 1.85, color: output ? TEXT : MUTED,
          }}>
            {output
              ? <span dangerouslySetInnerHTML={{ __html: output.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>") }} />
              : "Select audience and topic on the left, then click Generate to see Claude draft a professional executive summary in real time."}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Tab: AutoML ───────────────────────────────────────────────
function AutoMLTab() {
  const [output, setOutput] = useState("");
  const [loading, setLoading] = useState(false);

  async function generate() {
    setLoading(true); setOutput("");
    try {
      const text = await callClaude("You are a senior ML engineer giving practical model selection advice.", AUTOML_MSG);
      setOutput(text);
    } catch (e) { setOutput("Error: " + e.message); }
    setLoading(false);
  }

  const rows = [
    ["Training Time", "~45 seconds", "~2 hours", "🏆 BQML"],
    ["Code Required", "4 lines SQL", "~80 lines Python", "🏆 BQML"],
    ["Nov 2023 Prediction", "₹8,71,240", "₹9,08,582", "🏆 BQML closer"],
    ["Dec 2023 Prediction", "₹9,24,100", "₹9,23,493", "Tie"],
    ["MAE (2 months)", "₹18,200", "₹21,300", "🏆 BQML"],
    ["R-squared", "0.961", "0.978", "🏆 Manual"],
    ["Seasonality Detection", "Automatic ✓", "Not captured ✗", "🏆 BQML"],
    ["Interpretability", "Low (black-box)", "High (equation)", "🏆 Manual"],
    ["Ease of Use", "Very Easy", "Moderate", "🏆 BQML"],
  ];

  return (
    <div>
      <div style={{ background: "rgba(26,79,173,0.12)", border: `1px solid rgba(46,117,212,0.25)`, borderLeft: `3px solid ${MID}`, borderRadius: 10, padding: "14px 18px", fontSize: 13, marginBottom: 20, lineHeight: 1.6 }}>
        <strong style={{ color: ACCENT }}>What this does:</strong> Documents BigQuery ML ARIMA_PLUS vs manual Python regression, with live Claude commentary on the tradeoffs.
      </div>

      <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 16, padding: 26, marginBottom: 18 }}>
        <div style={{ fontSize: 12, color: MUTED, textTransform: "uppercase", letterSpacing: "1px", fontWeight: 700, marginBottom: 14 }}>📟 BigQuery ML — 4-Line AutoML SQL</div>
        <div style={{ background: "rgba(6,13,31,0.9)", border: `1px solid ${BORDER}`, borderRadius: 10, padding: 18, fontFamily: "monospace", fontSize: 13, lineHeight: 1.8, whiteSpace: "pre-wrap" }}>
          <span style={{ color: "#6b7280" }}>-- BigQuery ML: ShopSmart Revenue Forecast</span>{"\n"}
          <span style={{ color: "#60a5fa" }}>CREATE OR REPLACE MODEL</span>{" shopsmart.revenue_forecast\n"}
          <span style={{ color: "#60a5fa" }}>OPTIONS</span>{"(\n"}
          {"  model_type = "}<span style={{ color: "#34d399" }}>'ARIMA_PLUS'</span>{",\n"}
          {"  time_series_timestamp_col = "}<span style={{ color: "#34d399" }}>'month'</span>{",\n"}
          {"  time_series_data_col = "}<span style={{ color: "#34d399" }}>'revenue'</span>{",\n"}
          {"  auto_arima = "}<span style={{ color: "#60a5fa" }}>TRUE</span>{"\n) "}
          <span style={{ color: "#60a5fa" }}>AS</span>{" (\n  "}
          <span style={{ color: "#60a5fa" }}>SELECT</span>{" DATE_TRUNC(order_date, MONTH) AS month,\n         "}
          <span style={{ color: "#a78bfa" }}>SUM</span>{"(total_amount) AS revenue\n  "}
          <span style={{ color: "#60a5fa" }}>FROM</span>{" orders "}
          <span style={{ color: "#60a5fa" }}>WHERE</span>{" status = "}<span style={{ color: "#34d399" }}>'Completed'</span>
          {"\n  "}<span style={{ color: "#60a5fa" }}>GROUP BY</span>{" 1\n);"}
        </div>
      </div>

      <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 16, padding: 26, marginBottom: 18 }}>
        <div style={{ fontSize: 12, color: MUTED, textTransform: "uppercase", letterSpacing: "1px", fontWeight: 700, marginBottom: 16 }}>📊 AutoML vs Manual Python — Comparison</div>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ background: `linear-gradient(135deg,${DARK},${MID})` }}>
              {["Metric", "BigQuery ML (AutoML)", "Manual Python", "Winner"].map(h => (
                <th key={h} style={{ padding: "10px 14px", textAlign: "left", color: "#fff", fontSize: 12, textTransform: "uppercase", letterSpacing: "0.5px" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([m, a, b, w], i) => (
              <tr key={m} style={{ background: i % 2 === 0 ? "transparent" : "rgba(30,48,96,0.2)" }}>
                <td style={{ padding: "10px 14px", borderBottom: `1px solid ${BORDER}` }}>{m}</td>
                <td style={{ padding: "10px 14px", borderBottom: `1px solid ${BORDER}`, color: MUTED }}>{a}</td>
                <td style={{ padding: "10px 14px", borderBottom: `1px solid ${BORDER}`, color: MUTED }}>{b}</td>
                <td style={{ padding: "10px 14px", borderBottom: `1px solid ${BORDER}`, color: w.startsWith("🏆") ? GREEN : MUTED, fontWeight: 600 }}>{w}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{ background: CARD, border: `1px solid ${BORDER}`, borderRadius: 16, padding: 26 }}>
        <div style={{ fontSize: 12, color: MUTED, textTransform: "uppercase", letterSpacing: "1px", fontWeight: 700, marginBottom: 14 }}>🤖 Claude's Analysis of These Results</div>
        <RunBtn onClick={generate} disabled={loading}>
          {loading ? <><Spinner />Analysing…</> : <><span>⚡</span> Get Claude's Analysis</>}
        </RunBtn>
        <OutputBox content={output} isSQL={false} />
      </div>
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────
export default function App() {
  const [tab, setTab] = useState("sql");
  const tabs = [
    { id: "sql", icon: "🗄️", label: "SQL Generator" },
    { id: "chat", icon: "💬", label: "AI Data Chat" },
    { id: "summary", icon: "📝", label: "Exec Summary" },
    { id: "automl", icon: "🔬", label: "AutoML Results" },
  ];

  return (
    <div style={{ background: BG, minHeight: "100vh", color: TEXT, fontFamily: "'Segoe UI', sans-serif" }}>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-thumb { background: ${BORDER}; border-radius: 4px; }
      `}</style>

      {/* Header */}
      <div style={{ background: "rgba(6,13,31,0.95)", borderBottom: `1px solid ${BORDER}`, padding: "18px 32px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ width: 40, height: 40, borderRadius: 10, background: `linear-gradient(135deg,${DARK},${MID})`, display: "grid", placeItems: "center", fontSize: 18 }}>🤖</div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 16 }}>ShopSmart AI-Assisted Analysis</div>
            <div style={{ fontSize: 11, color: MUTED, fontFamily: "monospace" }}>CAPSTONE DELIVERABLE 4 — AI TOOLS DOCUMENTATION</div>
          </div>
        </div>
        <div style={{ background: "rgba(244,162,39,0.12)", border: "1px solid rgba(244,162,39,0.3)", color: ACCENT, padding: "6px 14px", borderRadius: 20, fontSize: 11, fontFamily: "monospace" }}>⚡ Claude Sonnet</div>
      </div>

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "32px 24px 80px" }}>
        {/* Metrics */}
        <div style={{ display: "flex", gap: 12, marginBottom: 28 }}>
          <MetricCard label="Total Revenue" value="₹67.4L" sub="FY 2023 Completed" color={GREEN} />
          <MetricCard label="Checkout Lift" value="+68.1%" sub="A/B test conversion" color={GREEN} />
          <MetricCard label="Revenue R²" value="0.978" sub="Regression model fit" color={ACCENT} />
          <MetricCard label="Churn AUC" value="0.94+" sub="Random Forest model" color={GREEN} />
        </div>

        {/* Tabs */}
        <div style={{ display: "flex", gap: 6, marginBottom: 28, background: CARD, border: `1px solid ${BORDER}`, borderRadius: 12, padding: 6 }}>
          {tabs.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{
              flex: 1, padding: "10px 12px", border: "none", borderRadius: 8, cursor: "pointer",
              background: tab === t.id ? `linear-gradient(135deg,${DARK},${MID})` : "none",
              color: tab === t.id ? "#fff" : MUTED, fontSize: 13, fontWeight: 500,
              boxShadow: tab === t.id ? `0 4px 16px rgba(46,117,212,0.3)` : "none",
              transition: "all .2s", display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
            }}>
              <span>{t.icon}</span>{t.label}
            </button>
          ))}
        </div>

        {/* Panels */}
        {tab === "sql" && <SQLTab />}
        {tab === "chat" && <ChatTab />}
        {tab === "summary" && <SummaryTab />}
        {tab === "automl" && <AutoMLTab />}
      </div>
    </div>
  );
}
