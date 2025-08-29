import React, { useEffect, useState } from "react";
import { PieChart, Pie, Cell, Tooltip, Legend } from "recharts";

function Report() {
  const [report, setReport] = useState(null);
  const [start, setStart] = useState("2025-08-01");
  const [end, setEnd] = useState("2025-08-10");

  useEffect(() => {
    fetch("http://localhost:8000/report/1")
      .then(res => res.json())
      .then(data => setReport(data));
  }, []);

  const handleDownload = () => {
    const svgElement = document.querySelector("svg"); // get chart SVG
    const svgData = new XMLSerializer().serializeToString(svgElement);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const img = new Image();

    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);
      const pngData = canvas.toDataURL("image/png");

      fetch("http://localhost:8000/download-report/1", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ start, end, chart: pngData })
      })
        .then(res => res.blob())
        .then(blob => {
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = "finance_report.pdf";
          a.click();
        })
        .catch(err => console.error("Download error:", err));
    };

    img.src =
      "data:image/svg+xml;base64," +
      btoa(unescape(encodeURIComponent(svgData)));
  };

  if (!report) return <p>Loading...</p>;
  if (report.message) return <p>{report.message}</p>;

  const data = [
    { name: "Income", value: report.total_income },
    { name: "Expense", value: report.total_expense }
  ];

  const COLORS = ["#0088FE", "#FF8042"];

  return (
    <div className="p-4">
      <h1 className="text-xl font-bold">📊 Finance Report</h1>
      <p><b>Total Income:</b> ₹{report.total_income}</p>
      <p><b>Total Expense:</b> ₹{report.total_expense}</p>
      <p><b>Balance:</b> ₹{report.balance}</p>

      <PieChart width={400} height={300}>
        <Pie data={data} dataKey="value" outerRadius={100} label>
          {data.map((entry, index) => (
            <Cell key={index} fill={COLORS[index % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip />
        <Legend />
      </PieChart>

      <div className="mt-4">
        <label>Start Date: </label>
        <input type="date" value={start} onChange={e => setStart(e.target.value)} />
        <label className="ml-2">End Date: </label>
        <input type="date" value={end} onChange={e => setEnd(e.target.value)} />
      </div>

      <button
        onClick={handleDownload}
        className="mt-4 p-2 bg-blue-600 text-white rounded"
      >
        📥 Download Report
      </button>
    </div>
  );
}

export default Report;
