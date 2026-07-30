import { useEffect, useState, useRef, type ChangeEvent } from "react";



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
  const [sources, setSources] = useState<string[]>(["finpay", "HR", "Engineering"]);
  const [newSource, setNewSource] = useState("");
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);

  const normalizeSourceString = (value: unknown): string | null => {
    if (typeof value !== "string") {
      return value == null ? null : String(value);
    }

    const trimmed = value.trim();
    if (trimmed.length >= 2 && trimmed.startsWith("\"") && trimmed.endsWith("\"")) {
      return trimmed.slice(1, -1);
    }

    return trimmed;
  };

  const scrollToBottom = () => {
    const container = containerRef.current;
    if (!container) return;
    container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // fetch persisted sources from backend on mount
  useEffect(() => {
    const fetchSources = async () => {
      try {
        const baseUrl = (import.meta as any).env.VITE_AI_ASSISTANT_SVC || "http://localhost:3000";
        const res = await fetch(`${baseUrl}/api/v2/rag/sources`);
        const data = await res.json();
        if (res.ok && data?.data) {
          const normalized = data.data
            .map(normalizeSourceString)
            .filter((item: any): item is string => Boolean(item));
          setSources(normalized);
          if (normalized.length) setSource(normalized[0]);
        }
      } catch (err) {
        console.log("Could not fetch sources", err);
      }
    };

    fetchSources();
  }, []);

  const addSource = async () => {
    const trimmed = newSource.trim();
    if (!trimmed) return;
    // require a file upload when creating new source
    if (!uploadFile) {
      setUploadStatus("Select a file to create a new source (upload required).");
      return;
    }

    // set the source to the new value and upload the file under that source
    setSource(trimmed);
    await uploadDocument(trimmed);
    setNewSource("");

    // refresh sources list from backend
    try {
      const baseUrl = (import.meta as any).env.VITE_AI_ASSISTANT_SVC || "http://localhost:3000";
      const res = await fetch(`${baseUrl}/api/v2/rag/sources`);
      const data = await res.json();
      console.log(`data:${JSON.stringify(data)}`);
      
      if (res.ok && data?.data) {
        setSources(data.data);
      }
    } catch (err) {
      console.log("Could not refresh sources", err);
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setUploadFile(file);
    setUploadStatus(null);
  };

  const uploadDocument = async (overrideSource?: string) => {
    if (!uploadFile) {
      setUploadStatus("Please select a PDF or TXT file first.");
      return;
    }

    const typedNewSource = newSource.trim();
    const usedSource = overrideSource ?? (typedNewSource || source);

    if (!usedSource) {
      setUploadStatus("Please select or add a source.");
      return;
    }

    const baseUrl = (import.meta as any).env.VITE_AI_ASSISTANT_SVC || "http://localhost:3000";
    const body = new FormData();
    body.append("source", usedSource);
    body.append("file", uploadFile);

    try {
      const res = await fetch(`${baseUrl}/api/v2/rag/upload`, {
        method: "POST",
        body,
      });

      const data = await res.json();
      if (!res.ok) {
        setUploadStatus(data.error || "Upload failed.");
        return;
      }

      setUploadStatus(`Upload successful: ${data.message}`);
      setUploadFile(null);

      // refresh sources after successful upload
      try {
        const sres = await fetch(`${baseUrl}/api/v2/rag/sources`);
        const sdata = await sres.json();
        if (sres.ok && Array.isArray(sdata?.data)) {
          const normalized = sdata.data
            .map(normalizeSourceString)
            .filter((item: any): item is string => Boolean(item));
          if (normalized.length > 0) setSources(normalized);
        }
      } catch (err) {
        // ignore
      }
    } catch (error) {
      setUploadStatus("Upload failed. Please try again.");
    }
  };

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
<div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
  <div style={{ flex: 1, minWidth: 240 }}>
    <label style={{ display: "block", marginBottom: 4, fontWeight: 600 }}>
      Document source
    </label>
    <select
      value={source}
      onChange={(e) => setSource(e.target.value)}
      style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid #ccc" }}
    >
      {sources.map((src) => (
        <option key={src} value={src}>
          {src === "finpay" ? "FinPay" : src}
        </option>
      ))}
    </select>
  </div>
  <div style={{ flex: 1, minWidth: 240 }}>
    <label style={{ display: "block", marginBottom: 4, fontWeight: 600 }}>
      Add new source
    </label>
    <div style={{ display: "flex", gap: 10 }}>
      <input
        value={newSource}
        onChange={(e) => setNewSource(e.target.value)}
        placeholder="Enter source name"
        style={{ flex: 1, padding: 10, borderRadius: 8, border: "1px solid #ccc" }}
      />
      <button
        onClick={addSource}
        style={{ padding: "10px 15px", borderRadius: 8, background: "#28a745", color: "white", border: "none" }}
      >
        Add
      </button>
    </div>
  </div>
</div>
<div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", marginBottom: 10 }}>
  <div style={{ flex: 1, minWidth: 240 }}>
    <label style={{ display: "block", marginBottom: 4, fontWeight: 600 }}>
      Upload PDF or text file
    </label>
    <input
      type="file"
      accept="application/pdf,text/plain"
      onChange={handleFileChange}
      disabled={loading}
      style={{ width: "100%" }}
    />
  </div>
  <button
    onClick={() => uploadDocument()}
    disabled={loading}
    style={{ padding: "10px 15px", borderRadius: 8, background: "#007bff", color: "white", border: "none", height: 42 }}
  >
    Upload Document
  </button>
</div>
{uploadStatus && (
  <div style={{ marginBottom: 15, color: uploadStatus.startsWith("Upload successful") ? "#155724" : "#721c24", background: uploadStatus.startsWith("Upload successful") ? "#d4edda" : "#f8d7da", padding: 10, borderRadius: 8 }}>
    {uploadStatus}
  </div>
)}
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
    </div>
  );
}

export default App;