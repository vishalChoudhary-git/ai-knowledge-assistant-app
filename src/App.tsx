import { useEffect, useState } from "react";
import { useRef } from "react";


type Message = {
  role: "user" | "assistant";
  content: string;
  sources?: string[]; 
};

function App() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [source, setSource] = useState("finpay");

  const scrollToBottom = () => {
    const container = containerRef.current;
    if (!container) return;
    container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const sendMessage = async () => {
    if (!input) return;

  const userMessage = input;

  setMessages((prev) => [...prev, { role: "user", content: userMessage }]);

  setInput("");
  setLoading(true);

  const baseUrl = (import.meta as any).env.VITE_AI_ASSISTANT_SVC || "http://localhost:3000";
  const res = await fetch(`${baseUrl}/api/v2/rag/query`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message: userMessage,
      stream: true,
      sessionId: "user-123",
      source
    }),
  });

  const reader = res.body?.getReader();
  const decoder = new TextDecoder("utf-8");

  let aiMessage = "";

  setMessages((prev) => [...prev, { role: "assistant", content: "" }]);

  while (true) {
    const { done, value } = await reader!.read();
    if (done) break;

    const chunk = decoder.decode(value);
    const lines = chunk.split("\n");

    for (const line of lines) {
      if (line.startsWith("data: ")) {
        const data = line.replace("data: ", "");

        if (data === "[DONE]") {
          setLoading(false);
          return;
        }
    
    try {
      const parsed = JSON.parse(data);

      if (parsed.type === "sources") {
        setMessages((prev) => {
          const updated = [...prev];
          updated[updated.length - 1].sources = parsed.data;
          return updated;
        });
        continue;
      }
    } catch(err) {
      console.log(`Error:${err} `)
    }
        aiMessage += data;

        setMessages((prev) => {
          const updated = [...prev];
          updated[updated.length - 1].content = aiMessage;
          return updated;
        });
      }
    }
  }
};
  return (
    <div style={{ maxWidth: 800, margin: "auto", padding: 20,fontFamily: "Arial" }}>
  <h2 style={{ textAlign: "center" }}>
  🤖 AI Knowledge Assistant
</h2>

<div
    ref={containerRef}
    style={{
      height: 400,
      overflowY: "auto",
      border: "1px solid #ddd",
      padding: 10,
      borderRadius: 10,
      marginBottom: 10,
    }}
>
  {messages.map((msg, i) => (
    <div
      key={i}
      style={{
        display: "flex",
        justifyContent: msg.role === "user" ? "flex-end" : "flex-start",
        marginBottom: 10,
      }}
    >
      <div
        style={{
          padding: "10px 15px",
          borderRadius: 12,
          maxWidth: "70%",
          background:
            msg.role === "user" ? "#007bff" : "#f1f1f1",
          color: msg.role === "user" ? "white" : "black",
        }}
      >
        {msg.content}
      {msg.sources && (
  <div style={{ marginTop: 8, fontSize: 12, color: "#555" }}>
    {/* <b>Sources:</b>
    <ul>
      {msg.sources.map((s, idx) => (
        <li key={idx}>{s}</li>
      ))}
    </ul> */}

  </div>

  
)}
      </div>
    </div>
  ))}

</div>
{loading && <div>AI is typing...</div>}
<div style={{ display: "flex", gap: 10 }}>
  <input
    value={input}
    onChange={(e) => setInput(e.target.value)}
    disabled={loading}
    onKeyDown={(e) => {
      if (e.key === "Enter") sendMessage();
    }}
    style={{
      flex: 1,
      padding: 10,
      borderRadius: 8,
      border: "1px solid #ccc",
    }}
  />

  <button
    onClick={sendMessage}
    disabled={loading}
    style={{
      padding: "10px 15px",
      borderRadius: 8,
      background: "#007bff",
      color: "white",
      border: "none",
    }}
  >
    Send
  </button>
</div>
<select
  value={source}
  onChange={(e) => setSource(e.target.value)}
  style={{ marginBottom: 10 }}
>
  <option value="finpay">FinPay</option>
  <option value="HR">HR Policy</option>
  <option value="Engineering">Engineering</option>
</select>
    </div>
  );
}

export default App;