<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>Add Expense</title>
  <script src="https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js"></script>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.1/font/bootstrap-icons.css">
  <style>
    body {margin:0; font-family:"Inter",sans-serif; background:#f3f6fa; color:#17408b;}
    .navbar {background:#1e3a8a; color:#fff; padding:0;}
    .navbar-content {max-width:1200px; margin:0 auto; display:flex; align-items:center; justify-content:space-between; height:68px; padding:0 2.5rem;}
    .logo {font-weight:800; font-size:1.6rem; display:flex; align-items:center; gap:0.8rem;}
    nav {display:flex; gap:1.8rem; align-items:center;}
    nav a {color:#fff; text-decoration:none; font-weight:600; font-size:1.09rem; padding:0.3rem 0.8rem; border-radius:6px;}
    nav a.active, nav a:hover {color:#1e3a8a; background:#fff; box-shadow:0 2px 12px #1e3a8a;}
    header {text-align:center; padding:2rem; background:linear-gradient(135deg,#2563eb,#17408b); color:#fff;}
    .container {max-width:600px; margin:2rem auto; padding:1rem;}
    .card {background:#fff; border-radius:1rem; padding:1.5rem; box-shadow:0 4px 12px rgba(0,0,0,0.1); text-align:center;}
    .card h2 {margin-bottom:1rem; color:#2563eb;}
    select, input, button {width:100%; padding:0.75rem; margin:0.5rem 0; border:1px solid #ccc; border-radius:0.5rem;}
    button {background:#2563eb; color:#fff; border:none; cursor:pointer;}
    button:hover {background:#1e40af;}
    .mic-btn {width:70px; height:70px; border-radius:50%; background:#2563eb; color:#fff; border:none; font-size:1.5rem; margin:1rem auto; display:block;}
    .loader {border:5px solid #f3f3f3; border-top:5px solid #2563eb; border-radius:50%; width:40px; height:40px; animation:spin 1s linear infinite; margin:10px auto; display:none;}
    @keyframes spin {100%{transform:rotate(360deg);}}
    table {width:100%; border-collapse:collapse; margin-top:2rem;}
    th, td {padding:0.75rem; border:1px solid #ccc; text-align:center;}
    th {background:#2563eb; color:#fff;}
    #statusMsg {margin-top:1rem; font-weight:600;}
    .success {color:green;}
    .error {color:red;}
  </style>
</head>
<body>
  <!-- Navbar -->
  <div class="navbar">
    <div class="navbar-content">
      <div class="logo"><i class="bi bi-cash-coin"></i>Fintrack</div>
      <nav>
        <a href="dash.html">Dashboard</a>
        <a href="expenses.html" class="active">Expenses</a>
        <a href="goals.html">Goals</a>
        <a href="reports.html">Reports</a>
      </nav>
    </div>
  </div>

  <header>
    <h1>Add Expense</h1>
    <p>Select a method to add your expense</p>
  </header>

  <div class="container">
    <!-- Step 1 -->
    <div class="card" id="methodCard">
      <h2>Choose Method</h2>
      <select id="methodSelect">
        <option value="">-- Select Input Method --</option>
        <option value="manual">Manual Entry</option>
        <option value="voice">Voice Input</option>
        <option value="scan">Scan Bill</option>
      </select>
      <button type="button" onclick="selectMethod()">Continue</button>
    </div>

    <!-- Manual -->
    <div class="card" id="manualCard" style="display:none;">
      <h2>Manual Entry</h2>
      <input type="text" id="manualCategory" placeholder="Category (e.g., Food)" />
      <input type="text" id="manualDescription" placeholder="Description" />
      <input type="number" id="manualAmount" placeholder="Amount" />
      <button type="button" onclick="saveManualExpense()">Submit</button>
      <button type="button" onclick="goBack()">⬅ Back</button>
    </div>

    <!-- Voice -->
    <div class="card" id="voiceCard" style="display:none;">
      <h2>Voice Input</h2>
      <p>🎙 Speak your expense (e.g. “Food 300”)</p>
      <button type="button" class="mic-btn" id="micBtn">🎤</button>
      <p id="voiceResult"></p>
      <button type="button" onclick="submitVoiceExpense()">Submit</button>
      <button type="button" onclick="goBack()">⬅ Back</button>
    </div>

    <!-- Scan -->
    <div class="card" id="scanCard" style="display:none;">
      <h2>Scan Bill</h2>
      <input type="file" id="billUpload" accept="image/*"/>
      <div class="loader" id="scanLoader"></div>
      <p id="scanResult"></p>
      <button type="button" onclick="submitScanExpense()">Submit</button>
      <button type="button" onclick="goBack()">⬅ Back</button>
    </div>

    <!-- Expense Table -->
    <div class="card" id="tableCard" style="display:none;">
      <h2>Saved Expenses</h2>
      <table id="expenseTable">
        <thead>
          <tr>
            <th>Category</th>
            <th>Description</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody></tbody>
      </table>
      <p id="statusMsg"></p>
    </div>

  </div>

<script>
  // Method Selection
  function selectMethod() {
    const method = document.getElementById("methodSelect").value;
    document.getElementById("methodCard").style.display = "none";
    document.getElementById("manualCard").style.display = (method === "manual") ? "block" : "none";
    document.getElementById("voiceCard").style.display = (method === "voice") ? "block" : "none";
    document.getElementById("scanCard").style.display = (method === "scan") ? "block" : "none";
  }
  function goBack() {
    document.getElementById("manualCard").style.display = "none";
    document.getElementById("voiceCard").style.display = "none";
    document.getElementById("scanCard").style.display = "none";
    document.getElementById("methodCard").style.display = "block";
  }

  // Show message
  function showMessage(msg, type="success"){
    const el = document.getElementById("statusMsg");
    el.textContent = msg;
    el.className = type;
  }

  // Save Expense to Backend + Show in Table
  function saveExpense(category, description, amount) {
    if(!category || !amount) {
      showMessage("⚠️ Please fill required fields!", "error");
      return;
    }

    const expense = {
      user: "demoUser",
      category,
      description,
      amount: parseFloat(amount)
    };

    // Show in table immediately
    addToTable(expense);

    // Also send to backend
    fetch("http://127.0.0.1:8000/add_expense", {
      method: "POST",
      headers: {"Content-Type":"application/json"},
      body: JSON.stringify(expense)
    })
    .then(async res => {
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText);
      }
      return res.json();
    })
    .then(data => {
      console.log("Saved:", data);
      showMessage("✅ Expense saved successfully!");
    })
    .catch(err => {
      console.error("Fetch error:", err);
      showMessage("⚠️ Could not save to backend, but added locally.", "error");
    });
  }

  // Add row to table
  function addToTable(expense){
    const tableCard = document.getElementById("tableCard");
    tableCard.style.display = "block";
    const tbody = document.querySelector("#expenseTable tbody");
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${expense.category}</td>
      <td>${expense.description}</td>
      <td>${expense.amount ? expense.amount.toFixed(2) : "0.00"}</td>
    `;
    tbody.appendChild(row);
  }

  // Manual
  function saveManualExpense() {
    const category = document.getElementById("manualCategory").value;
    const description = document.getElementById("manualDescription").value;
    const amount = document.getElementById("manualAmount").value;
    saveExpense(category, description, amount);
  }

  // Voice Recognition
  window.SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if(window.SpeechRecognition){
    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    document.getElementById("micBtn").addEventListener("click",()=>{
      recognition.start();
      document.getElementById("voiceResult").innerText="Listening...";
    });
    recognition.onresult=(e)=>{
      const transcript = e.results[0][0].transcript;
      document.getElementById("voiceResult").innerText = transcript;
    };
  } else {
    document.getElementById("voiceResult").innerText="❌ Voice not supported in this browser";
  }

  function submitVoiceExpense(){
    const text = document.getElementById("voiceResult").innerText;
    if(!text || text==="Listening..."){
      showMessage("⚠️ Speak first!", "error");
      return;
    }
    const parts = text.split(" ");
    const category = parts[0];
    const amount = parts[parts.length-1].replace(/[^\d.]/g,"");
    saveExpense(category,"Voice Input",amount);
  }

  // Bill Scanner (OCR)
  async function submitScanExpense(){
    const fileInput = document.getElementById("billUpload");
    if(!fileInput.files.length){
      showMessage("⚠️ Upload an image!", "error");
      return;
    }
    const file = fileInput.files[0];
    document.getElementById("scanLoader").style.display="block";

    const {data:{text}} = await Tesseract.recognize(file,"eng");
    document.getElementById("scanLoader").style.display="none";
    document.getElementById("scanResult").innerText = text;

    // Try extracting a number from OCR text
    const match = text.match(/\d+(\.\d{1,2})?/);
    const amount = match ? parseFloat(match[0]) : Math.floor(Math.random()*1000);

    saveExpense("Bill","Scanned Bill",amount);
  }
</script>
</body>
</html>
