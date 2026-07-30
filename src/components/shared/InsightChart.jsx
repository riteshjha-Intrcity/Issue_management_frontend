function InsightChart({ title, data }) {
  const safeData = Array.isArray(data) ? data : [];
  const maxValue = Math.max(1, ...safeData.map((item) => Number(item.value) || 0));

  return (
    <div
      style={{
        background: "#ffffff",
        borderRadius: "14px",
        padding: "14px 16px",
        border: "1px solid #e5e7eb",
      }}
    >
      <div style={{ fontSize: "12px", fontWeight: 700, color: "#4f46e5", textTransform: "uppercase", letterSpacing: "0.08em" }}>
        {title}
      </div>

      <div style={{ marginTop: "10px", display: "flex", flexDirection: "column", gap: "8px" }}>
        {safeData.map((item) => {
          const width = Math.max(8, ((Number(item.value) || 0) / maxValue) * 100);
          return (
            <div key={item.label}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                <span style={{ fontSize: "12px", color: "#475569" }}>{item.label}</span>
                <strong style={{ fontSize: "12px", color: "#0f172a" }}>{item.value}</strong>
              </div>
              <div style={{ height: "8px", borderRadius: "999px", background: "#e5e7eb", overflow: "hidden" }}>
                <div
                  style={{
                    width: `${width}%`,
                    height: "100%",
                    borderRadius: "999px",
                    background: item.color || "#2563eb",
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default InsightChart;
