
import { useLocation, useNavigate } from "react-router";
import { useEffect, useRef, useState } from "react";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

import { getCustomerAccounts } from "../services/accountService";
import { changePassword } from "../services/customerService";

import {
  depositMoney,
  withdrawMoney,
  transferMoney,
  getCustomerTransactions
} from "../services/transactionService";

import "./Dashboard.css";

function Dashboard() {
  const navigate = useNavigate();
  const location = useLocation();

  // Identify the current page
  const currentPage =
    location.pathname.replace("/dashboard", "") || "/";

  const isDashboard = currentPage === "/";

  // Navigate to Quick Actions
  function goToQuickActions() {
    if (isDashboard) {
      document.getElementById("quick-actions")?.scrollIntoView({
        behavior: "smooth"
      });
    } else {
      navigate("/dashboard", {
        state: { scrollToQuickActions: true }
      });
    }
  }

  // Scroll to Quick Actions after returning to dashboard
  useEffect(() => {
    if (location.state?.scrollToQuickActions) {
      document.getElementById("quick-actions")?.scrollIntoView({
        behavior: "smooth"
      });

      navigate("/dashboard", {
        replace: true,
        state: null
      });
    }
  }, [location.pathname, location.state, navigate]);

  // Logged-in customer details
  const storedCustomer = JSON.parse(
    localStorage.getItem("customer") || "null"
  );

  const customer = location.state?.customer || storedCustomer;

  const customerId = customer?.id;
  const customerName = customer?.fullName || "Customer";
  const customerEmail = customer?.email || "Account Holder";

  // Account states
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Profile states
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState("");
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileName, setProfileName] = useState("");
  const [profilePhone, setProfilePhone] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMessage, setProfileMessage] = useState("");

  // Change Password states
  const [showChangePasswordForm, setShowChangePasswordForm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");

  // Transaction history states
  const [transactions, setTransactions] = useState([]);
  const [transactionLoading, setTransactionLoading] = useState(true);
  const [transactionError, setTransactionError] = useState("");

  // Transaction filters
  const [filterType, setFilterType] = useState("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  // Create account states
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [accountType, setAccountType] = useState("SAVINGS");
  const [creating, setCreating] = useState(false);
  const [createMessage, setCreateMessage] = useState("");

  // Deposit states
  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [depositAmount, setDepositAmount] = useState("");
  const [depositing, setDepositing] = useState(false);
  const [depositMessage, setDepositMessage] = useState("");
  const [depositError, setDepositError] = useState("");
  const depositIdempotencyKey = useRef(null);

  // Withdrawal states
  const [withdrawAccountId, setWithdrawAccountId] = useState("");
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [withdrawing, setWithdrawing] = useState(false);
  const [withdrawMessage, setWithdrawMessage] = useState("");
  const [withdrawError, setWithdrawError] = useState("");
  const withdrawIdempotencyKey = useRef(null);

  // Transfer states
  const [transferSenderAccountId, setTransferSenderAccountId] = useState("");
  const [receiverAccountNumber, setReceiverAccountNumber] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [transferring, setTransferring] = useState(false);
  const [transferMessage, setTransferMessage] = useState("");
  const [transferError, setTransferError] = useState("");
  const transferIdempotencyKey = useRef(null);

  // Fetch customer accounts
  async function fetchAccounts() {
    if (!customerId) {
      setError("Customer details not found. Please login again.");
      setLoading(false);
      return;
    }

    try {
      setError("");
      const data = await getCustomerAccounts(customerId);
      setAccounts(data);
    } catch (err) {
      setError(err.message || "Unable to fetch accounts.");
    } finally {
      setLoading(false);
    }
  }

  // Fetch customer transaction history
  async function fetchTransactions() {
    if (!customerId) {
      setTransactionError("Please login again.");
      setTransactionLoading(false);
      return;
    }

    try {
      setTransactionError("");
      const data = await getCustomerTransactions(customerId);
      setTransactions(data);
    } catch (err) {
      setTransactionError(
        err.message || "Unable to fetch transactions."
      );
    } finally {
      setTransactionLoading(false);
    }
  }

  // Fetch customer profile
  async function fetchProfile() {
    try {
      setProfileLoading(true);
      setProfileError("");

      if (!customerId) {
        throw new Error(
          "Customer details not found. Please login again."
        );
      }

      const token = localStorage.getItem("token");

      if (!token) {
        throw new Error("Please login again.");
      }

      const response = await fetch(
        "http://localhost:8080/api/customers/profile",
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (!response.ok) {
        throw new Error("Unable to fetch profile details.");
      }

      const data = await response.json();

      setProfile(data);
      setProfileName(data.fullName || "");
      setProfilePhone(data.phoneNumber || "");

      localStorage.setItem(
  "customer",
  JSON.stringify({
    id: data.id,
    fullName: data.fullName,
    email: data.email,
    role: data.role || customer?.role
  })
);

    } catch (err) {
      setProfileError(err.message || "Unable to load profile.");
    } finally {
      setProfileLoading(false);
    }
  }

  // Update customer profile
  async function handleProfileUpdate(event) {
    event.preventDefault();

    setProfileMessage("");
    setProfileError("");

    if (profileName.trim().length < 2) {
      setProfileError("Name must contain at least 2 characters.");
      return;
    }

    if (!/^[0-9]{10}$/.test(profilePhone)) {
      setProfileError(
        "Phone number must contain exactly 10 digits."
      );
      return;
    }

    try {
      setProfileSaving(true);

      const token = localStorage.getItem("token");

      const response = await fetch(
        "http://localhost:8080/api/customers/profile",
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            fullName: profileName.trim(),
            phoneNumber: profilePhone
          })
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(
          errorData?.message || "Unable to update profile."
        );
      }

      const updatedProfile = await response.json();

      setProfile(updatedProfile);
      setProfileName(updatedProfile.fullName);
      setProfilePhone(updatedProfile.phoneNumber);

      localStorage.setItem(
  "customer",
  JSON.stringify({
    id: updatedProfile.id,
    fullName: updatedProfile.fullName,
    email: updatedProfile.email,
    role: updatedProfile.role || customer?.role
  })
);

      setProfileMessage("Profile updated successfully!");
      setIsEditingProfile(false);

    } catch (err) {
      setProfileError(err.message || "Profile update failed.");
    } finally {
      setProfileSaving(false);
    }
  }

  // Change customer password
  async function handleChangePassword(event) {
    event.preventDefault();

    setPasswordMessage("");
    setPasswordError("");

    if (newPassword.length < 8) {
      setPasswordError(
        "New password must contain at least 8 characters."
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError(
        "New password and confirm password do not match."
      );
      return;
    }

    try {
      setPasswordSaving(true);

      const response = await changePassword({
        currentPassword,
        newPassword,
        confirmPassword
      });

      setPasswordMessage(response.message);

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

    } catch (err) {
      setPasswordError(
        err.message || "Unable to change password."
      );
    } finally {
      setPasswordSaving(false);
    }
  }

  // Load accounts, transactions and profile
  useEffect(() => {
    fetchAccounts();
    fetchTransactions();
    fetchProfile();
  }, [customerId]);

  // Calculate total balance
  const totalBalance = accounts.reduce(
    (total, account) => total + Number(account.balance),
    0
  );

  // Filter transactions by type and date
  const filteredTransactions = transactions.filter((transaction) => {
    const transactionDate =
      transaction.transactionDate?.slice(0, 10);

    const matchesType =
      filterType === "ALL" ||
      transaction.transactionType === filterType ||
      (
        filterType === "TRANSFER" &&
        (
          transaction.transactionType === "TRANSFER_SENT" ||
          transaction.transactionType === "TRANSFER_RECEIVED"
        )
      );

    const matchesFromDate =
      !fromDate || transactionDate >= fromDate;

    const matchesToDate =
      !toDate || transactionDate <= toDate;

    return matchesType && matchesFromDate && matchesToDate;
  });

  // Transaction overview calculations
  const totalDeposits = transactions
    .filter((transaction) =>
      transaction.transactionType === "DEPOSIT"
    )
    .reduce(
      (total, transaction) => total + Number(transaction.amount || 0),
      0
    );

  const totalWithdrawals = transactions
    .filter((transaction) =>
      transaction.transactionType === "WITHDRAWAL"
    )
    .reduce(
      (total, transaction) => total + Number(transaction.amount || 0),
      0
    );

  const totalMoneyTransferred = transactions
    .filter((transaction) =>
      transaction.transactionType === "TRANSFER_SENT"
    )
    .reduce(
      (total, transaction) => total + Number(transaction.amount || 0),
      0
    );

  const totalMoneyReceived = transactions
    .filter((transaction) =>
      transaction.transactionType === "TRANSFER_RECEIVED"
    )
    .reduce(
      (total, transaction) => total + Number(transaction.amount || 0),
      0
    );

  // Download transaction statement as PDF
  const downloadStatement = () => {
    if (filteredTransactions.length === 0) return;

    const doc = new jsPDF();

    const creditTypes = ["DEPOSIT", "TRANSFER_RECEIVED"];
    const debitTypes = ["WITHDRAWAL", "TRANSFER_SENT"];

    doc.setFontSize(20);
    doc.setTextColor(20, 48, 75);
    doc.text("SecureBank", 14, 20);

    doc.setFontSize(12);
    doc.setTextColor(80, 80, 80);
    doc.text("Account Transaction Statement", 14, 30);

    doc.setFontSize(10);
    doc.text(`Customer Name: ${customerName}`, 14, 42);
    doc.text(`Email: ${customerEmail}`, 14, 49);
    doc.text(
      `Generated On: ${new Date().toLocaleDateString("en-IN")}`,
      14,
      56
    );

    const tableRows = filteredTransactions.map((transaction) => {
      const transactionType = transaction.transactionType;
      const isCredit = creditTypes.includes(transactionType);
      const isDebit = debitTypes.includes(transactionType);

      return [
        transactionType,
        transaction.accountNumber || "-",
        new Date(transaction.transactionDate).toLocaleDateString("en-IN"),
        `${isDebit ? "-" : isCredit ? "+" : ""} Rs. ${Number(
          transaction.amount
        ).toFixed(2)}`,
        transaction.status
      ];
    });

    autoTable(doc, {
      startY: 65,
      head: [[
        "Transaction Type",
        "Account Number",
        "Date",
        "Amount",
        "Status"
      ]],
      body: tableRows,
      theme: "grid",
      headStyles: {
        fillColor: [20, 48, 75]
      },
      styles: {
        fontSize: 9,
        cellPadding: 3
      }
    });

    const finalY = doc.lastAutoTable.finalY + 12;

    doc.setFontSize(10);
    doc.setTextColor(20, 48, 75);

    doc.text(
      `Total Transactions: ${filteredTransactions.length}`,
      14,
      finalY
    );

    doc.save("SecureBank_Statement.pdf");
  };
  // Create a new bank account
async function handleCreateAccount(event){
    event.preventDefault();

    setCreateMessage("");
    setCreating(true);

    try {
        const token = localStorage.getItem("token");

        if (!token) {
            throw new Error("Please login again.");
        }

        const response = await fetch(
            `http://localhost:8080/api/accounts/create/${customerId}?accountType=${encodeURIComponent(accountType)}`,
            {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        const data = await response.json().catch(() => null);

        if (!response.ok) {
            throw new Error(
            data?.message || "Unable to create account."
          );
        }

        setCreateMessage("Account created successfully!");
        setShowCreateForm(false);

        await fetchAccounts();

    } catch (err) {
        setCreateMessage(
            err.message || "Unable to create account."
        );
    } finally {
        setCreating(false);
    }
}
  // Handle deposit
  async function handleDeposit(event) {
    event.preventDefault();

    setDepositMessage("");
    setDepositError("");

    const accountId = selectedAccountId || accounts[0]?.id;

    if (!accountId) {
      setDepositError("Please select an account.");
      return;
    }

    const amount = Number(depositAmount);

    if (!Number.isFinite(amount) || amount <= 0) {
      setDepositError("Please enter an amount greater than zero.");
      return;
    }

    try {
      setDepositing(true);

      if (!depositIdempotencyKey.current) {
    depositIdempotencyKey.current = crypto.randomUUID();
}

await depositMoney(
    Number(accountId),
    amount,
    depositIdempotencyKey.current
);

depositIdempotencyKey.current = null;

      setDepositMessage("Money deposited successfully!");
      setDepositAmount("");
      setLoading(true);

      await fetchAccounts();
      await fetchTransactions();

    } catch (err) {
      setDepositError(
        err.message || "Deposit failed. Please try again."
      );
    } finally {
      setDepositing(false);
    }
  }

  // Handle withdrawal
  async function handleWithdraw(event) {
    event.preventDefault();

    setWithdrawMessage("");
    setWithdrawError("");

    const accountId = withdrawAccountId || accounts[0]?.id;

    if (!accountId) {
      setWithdrawError("Please select an account.");
      return;
    }

    const amount = Number(withdrawAmount);

    if (!Number.isFinite(amount) || amount <= 0) {
      setWithdrawError("Please enter an amount greater than zero.");
      return;
    }

    const selectedAccount = accounts.find(
      (account) => Number(account.id) === Number(accountId)
    );

    if (!selectedAccount) {
      setWithdrawError("Selected account not found.");
      return;
    }

    if (amount > Number(selectedAccount.balance)) {
      setWithdrawError("Insufficient balance!");
      return;
    }

    try {
      setWithdrawing(true);

      if (!withdrawIdempotencyKey.current) {
    withdrawIdempotencyKey.current = crypto.randomUUID();
}

await withdrawMoney(
    Number(accountId),
    amount,
    withdrawIdempotencyKey.current
);

withdrawIdempotencyKey.current = null;

      setWithdrawMessage("Money withdrawn successfully!");
      setWithdrawAmount("");
      setWithdrawAccountId("");
      setLoading(true);

      await fetchAccounts();
      await fetchTransactions();

    } catch (err) {
      setWithdrawError(
        err.message || "Withdrawal failed. Please try again."
      );
    } finally {
      setWithdrawing(false);
    }
  }

  // Handle money transfer
  async function handleTransfer(event) {
    event.preventDefault();

    setTransferMessage("");
    setTransferError("");

    const senderAccountId =
      transferSenderAccountId || accounts[0]?.id;

    const receiverNumber = receiverAccountNumber.trim();
    const amount = Number(transferAmount);

    if (!senderAccountId) {
      setTransferError("Please select a sender account.");
      return;
    }

    if (!receiverNumber) {
      setTransferError("Please enter the receiver account number.");
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      setTransferError("Please enter a valid amount greater than zero.");
      return;
    }

    const senderAccount = accounts.find(
      (account) =>
        Number(account.id) === Number(senderAccountId)
    );

    if (!senderAccount) {
      setTransferError("Selected sender account not found.");
      return;
    }

    if (
      senderAccount.accountNumber.toUpperCase() ===
      receiverNumber.toUpperCase()
    ) {
      setTransferError(
        "You cannot transfer money to the same account."
      );
      return;
    }

    if (amount > Number(senderAccount.balance)) {
      setTransferError("Insufficient balance!");
      return;
    }

    try {
      setTransferring(true);

      if (!transferIdempotencyKey.current) {
    transferIdempotencyKey.current = crypto.randomUUID();
}

await transferMoney(
    Number(senderAccountId),
    receiverNumber,
    amount,
    transferIdempotencyKey.current
);

transferIdempotencyKey.current = null;
      setTransferMessage("Money transferred successfully!");

      setTransferSenderAccountId("");
      setReceiverAccountNumber("");
      setTransferAmount("");
      setLoading(true);

      await fetchAccounts();
      await fetchTransactions();

    } catch (err) {
      setTransferError(
        err.message || "Transfer failed. Please try again."
      );
    } finally {
      setTransferring(false);
    }
  }

  // Logout
  function handleLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("customer");
    navigate("/");
  }

  return (
    <div className="dashboard-container">

      {/* Sidebar */}
      <aside className="dashboard-sidebar">

        <div className="dashboard-logo">
          <span>S</span>
          <h2>SecureBank</h2>
        </div>

        <nav className="sidebar-menu">

          {/* Dashboard */}
          <a
            href="/dashboard"
            className={isDashboard ? "active" : ""}
            onClick={(event) => {
              event.preventDefault();
              navigate("/dashboard");
            }}
          >
            <span>⌂</span> Dashboard
          </a>

          {/* Deposit */}
          <a
            href="/dashboard/deposit"
            className={currentPage === "/deposit" ? "active" : ""}
            onClick={(event) => {
              event.preventDefault();
              navigate("/dashboard/deposit");
            }}
          >
            <span>₹</span> Deposit
          </a>

          {/* Transfer */}
          <a
            href="/dashboard/transfer"
            className={currentPage === "/transfer" ? "active" : ""}
            onClick={(event) => {
              event.preventDefault();
              navigate("/dashboard/transfer");
            }}
          >
            <span>⇄</span> Transfer
          </a>

          {/* Withdrawal */}
          <a
            href="/dashboard/withdraw"
            className={currentPage === "/withdraw" ? "active" : ""}
            onClick={(event) => {
              event.preventDefault();
              navigate("/dashboard/withdraw");
            }}
          >
            <span>↙</span> Withdrawal
          </a>

          {/* Statement */}
          <a
            href="/dashboard/statement"
            className={currentPage === "/statement" ? "active" : ""}
            onClick={(event) => {
              event.preventDefault();
              navigate("/dashboard/statement");
            }}
          >
            <span>▤</span> Statement
          </a>

          {/* My Accounts */}
          <a
            href="/dashboard"
            onClick={(event) => {
              event.preventDefault();
              navigate("/dashboard");

              setTimeout(() => {
                document.getElementById("accounts")?.scrollIntoView({
                  behavior: "smooth"
                });
              }, 100);
            }}
          >
            <span>▣</span> My Accounts
          </a>

          {/* Transaction Overview */}
          <a
            href="/dashboard"
            onClick={(event) => {
              event.preventDefault();
              navigate("/dashboard");

              setTimeout(() => {
                document.getElementById("transaction-overview")?.scrollIntoView({
                  behavior: "smooth"
                });
              }, 100);
            }}
          >
            <span>⇄</span> Transaction Overview
          </a>

          {/* Transactions */}
          <a
            href="/dashboard"
            onClick={(event) => {
              event.preventDefault();
              navigate("/dashboard");

              setTimeout(() => {
                document.getElementById("transactions")?.scrollIntoView({
                  behavior: "smooth"
                });
              }, 100);
            }}
          >
            <span>↔</span> Transactions
          </a>

          {/* Account Settings */}
          <a
            href="/dashboard"
            onClick={(event) => {
              event.preventDefault();
              navigate("/dashboard");

              setTimeout(() => {
                document.getElementById("account-settings")?.scrollIntoView({
                  behavior: "smooth"
                });
              }, 100);
            }}
          >
            <span>⚙</span> Account Settings
          </a>

        </nav>

        {/* Logout */}
        <button
          className="logout-button"
          onClick={handleLogout}
        >
          ↪ Logout
        </button>

      </aside>

      {/* Main Content */}
      <main className="dashboard-main" id="overview">

        {/* Dashboard Header */}
        <header className="dashboard-header">

          <div>
            <h1>
              {isDashboard
                ? "Dashboard"
                : currentPage === "/deposit"
                ? "Deposit Money"
                : currentPage === "/withdraw"
                ? "Withdraw Money"
                : currentPage === "/transfer"
                ? "Transfer Money"
                : currentPage === "/statement"
                ? "Account Statement"
                : "SecureBank"}
            </h1>

            <p>Welcome back to SecureBank!</p>
          </div>

          <div className="dashboard-user">

            <div className="user-avatar">
              {(profile?.fullName || customerName)
                .charAt(0)
                .toUpperCase()}
            </div>

            <div>
              <strong>{profile?.fullName || customerName}</strong>
              <small>{profile?.email || customerEmail}</small>
            </div>

          </div>

        </header>

        {/* Main Dashboard Page */}
        {isDashboard && (
          <>
            {/* Account Balance Overview */}
            <section className="balance-overview">

              <div className="balance-card total-balance-card">
                <div>
                  <p>Total Account Balance</p>

                  <h2>
                    {loading
                      ? "Loading..."
                      : `₹${totalBalance.toLocaleString("en-IN", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2
                        })}`}
                  </h2>

                  <small>Combined balance of all accounts</small>
                </div>

                <div className="balance-icon">₹</div>
              </div>

              {accounts.map((account) => (
                <div
                  className="balance-card individual-balance-card"
                  key={account.id}
                >
                  <div>
                    <p>{account.accountType} Account</p>

                    <h2>
                      ₹{Number(account.balance).toLocaleString("en-IN", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                      })}
                    </h2>

                    <small>{account.accountNumber}</small>
                  </div>

                  <div className="balance-icon">
                    {account.accountType === "SAVINGS" ? "S" : "C"}
                  </div>
                </div>
              ))}

            </section>

            {/* My Accounts */}
            <section className="dashboard-section" id="accounts">

              <div className="section-heading">
                <h2>My Accounts</h2>

                <button
                  className="create-account-button"
                  onClick={() => {
                    setShowCreateForm(!showCreateForm);
                    setCreateMessage("");
                  }}
                >
                  {showCreateForm
                    ? "Cancel"
                    : "+ Create New Account"}
                </button>
              </div>

              {showCreateForm && (
                <form
                  className="create-account-form"
                  onSubmit={handleCreateAccount}
                >
                  <label htmlFor="accountType">
                    Select Account Type
                  </label>

                  <select
                    id="accountType"
                    value={accountType}
                    onChange={(event) =>
                      setAccountType(event.target.value)
                    }
                  >
                    <option value="SAVINGS">Savings Account</option>
                    <option value="CURRENT">Current Account</option>
                  </select>

                  <button type="submit" disabled={creating}>
                    {creating ? "Creating..." : "Create Account"}
                  </button>

                  {createMessage && <p>{createMessage}</p>}
                </form>
              )}

              {loading && <p>Loading your accounts...</p>}

              {error && (
                <p className="account-error">{error}</p>
              )}

              {!loading && !error && accounts.length === 0 && (
                <p>No accounts found. Please create an account.</p>
              )}

              {!loading && !error && accounts.map((account) => (
                <div className="account-row" key={account.id}>
                  <div>
                    <strong>{account.accountType} Account</strong>
                    <p>Account Number: {account.accountNumber}</p>
                    <small>Account ID: {account.id}</small>
                  </div>

                  <div>
                    <strong>
                      ₹{Number(account.balance).toLocaleString("en-IN", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2
                      })}
                    </strong>

                    <p>{account.status}</p>
                  </div>
                </div>
              ))}

            </section>

            {/* Quick Actions */}
            <section
              className="dashboard-section"
              id="quick-actions"
            >
              <h2>Quick Actions</h2>

              <div className="action-grid">

                <button
                  className="action-card"
                  onClick={() => navigate("/dashboard/deposit")}
                >
                  <span>＋</span>
                  <strong>Deposit</strong>
                  <small>Add money</small>
                </button>

                <button
                  className="action-card"
                  onClick={() => navigate("/dashboard/withdraw")}
                >
                  <span>－</span>
                  <strong>Withdraw</strong>
                  <small>Withdraw money</small>
                </button>

                <button
                  className="action-card"
                  onClick={() => navigate("/dashboard/transfer")}
                >
                  <span>⇄</span>
                  <strong>Transfer</strong>
                  <small>Send money</small>
                </button>

                <button
                  className="action-card"
                  onClick={() => navigate("/dashboard/statement")}
                >
                  <span>▤</span>
                  <strong>Statement</strong>
                  <small>View statement</small>
                </button>

              </div>
            </section>

            {/* Transaction Overview */}
            <section
              className="dashboard-section"
              id="transaction-overview"
            >
              <div className="section-heading">
                <h2>Transaction Overview</h2>
                <span>All Time</span>
              </div>

              <div className="transaction-overview-grid">

                <div className="overview-card">
                  <div className="overview-icon deposit-icon">↓</div>
                  <p>Total Deposits</p>
                  <h3>
                    ₹{totalDeposits.toLocaleString("en-IN", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2
                    })}
                  </h3>
                </div>

                <div className="overview-card">
                  <div className="overview-icon withdrawal-icon">↑</div>
                  <p>Total Withdrawals</p>
                  <h3>
                    ₹{totalWithdrawals.toLocaleString("en-IN", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2
                    })}
                  </h3>
                </div>

                <div className="overview-card">
                  <div className="overview-icon transfer-icon">↗</div>
                  <p>Money Transferred</p>
                  <h3>
                    ₹{totalMoneyTransferred.toLocaleString("en-IN", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2
                    })}
                  </h3>
                </div>

                <div className="overview-card">
                  <div className="overview-icon received-icon">↙</div>
                  <p>Money Received</p>
                  <h3>
                    ₹{totalMoneyReceived.toLocaleString("en-IN", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2
                    })}
                  </h3>
                </div>

              </div>
            </section>

            {/* Recent Transactions */}
            <section
              className="dashboard-section transactions-section"
              id="transactions"
            >
              <div className="section-heading">
                <h2>Recent Transactions</h2>
                <span>Live Data</span>
              </div>

              <div className="transaction-filters">

                <div>
                  <label htmlFor="filterType">
                    Transaction Type
                  </label>

                  <select
                    id="filterType"
                    value={filterType}
                    onChange={(event) =>
                      setFilterType(event.target.value)
                    }
                  >
                    <option value="ALL">All Transactions</option>
                    <option value="DEPOSIT">Deposits</option>
                    <option value="WITHDRAWAL">Withdrawals</option>
                    <option value="TRANSFER">Transfers</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="fromDate">From Date</label>
                  <input
                    id="fromDate"
                    type="date"
                    value={fromDate}
                    onChange={(event) =>
                      setFromDate(event.target.value)
                    }
                  />
                </div>

                <div>
                  <label htmlFor="toDate">To Date</label>
                  <input
                    id="toDate"
                    type="date"
                    value={toDate}
                    onChange={(event) =>
                      setToDate(event.target.value)
                    }
                    min={fromDate || undefined}
                  />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setFilterType("ALL");
                    setFromDate("");
                    setToDate("");
                  }}
                >
                  Reset Filters
                </button>

              </div>

              {transactionLoading && (
                <p>Loading transactions...</p>
              )}

              {transactionError && (
                <p className="account-error">
                  {transactionError}
                </p>
              )}

              {!transactionLoading &&
                !transactionError &&
                filteredTransactions.length === 0 && (
                  <p>No transactions found.</p>
                )}

              {!transactionLoading &&
                !transactionError &&
                filteredTransactions.length > 0 && (

                  <div className="transaction-table">

                    <div className="transaction-row transaction-header">
                      <span>Transaction</span>
                      <span>Date</span>
                      <span>Amount</span>
                      <span>Status</span>
                    </div>

                    {filteredTransactions.map((transaction) => {
                      const isDebit =
                        transaction.transactionType === "WITHDRAWAL" ||
                        transaction.transactionType === "TRANSFER_SENT";

                      return (
                        <div
                          className="transaction-row"
                          key={transaction.id}
                        >
                          <span>
                            {transaction.transactionType}
                            <small>{transaction.accountNumber}</small>
                          </span>

                          <span>
                            {new Date(
                              transaction.transactionDate
                            ).toLocaleDateString("en-IN")}
                          </span>

                          <span className={isDebit ? "debit" : "credit"}>
                            {isDebit ? "- " : "+ "}
                            ₹{Number(transaction.amount).toLocaleString(
                              "en-IN",
                              {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2
                              }
                            )}
                          </span>

                          <span className="completed">
                            {transaction.status}
                          </span>
                        </div>
                      );
                    })}

                  </div>
                )}

            </section>

            {/* Account Settings */}
            <div
              id="account-settings"
              className="account-settings-group"
            >

              <section className="dashboard-section">
                <div className="section-heading">
                  <h2>Account Settings</h2>
                </div>

                <p className="settings-description">
                  Manage your personal information and account security
                  from one place.
                </p>
              </section>

              {/* My Profile */}
              <section
                className="dashboard-section"
                id="profile"
              >
                <div className="section-heading">
                  <h2>My Profile</h2>

                  {!isEditingProfile &&
                    !profileLoading &&
                    profile && (
                      <button
                        className="create-account-button"
                        onClick={() => {
                          setProfileName(profile?.fullName || "");
                          setProfilePhone(profile?.phoneNumber || "");
                          setProfileMessage("");
                          setProfileError("");
                          setIsEditingProfile(true);
                        }}
                      >
                        Edit Profile
                      </button>
                    )}
                </div>

                {profileLoading && (
                  <p>Loading profile details...</p>
                )}

                {profileError && (
                  <p className="account-error">{profileError}</p>
                )}

                {profileMessage && (
                  <p className="deposit-success">{profileMessage}</p>
                )}

                {!profileLoading &&
                  profile &&
                  !isEditingProfile && (
                    <div className="account-row profile-details">
                      <div>
                        <strong>Customer ID</strong>
                        <p>{profile.id}</p>

                        <strong>Full Name</strong>
                        <p>{profile.fullName}</p>

                        <strong>Email Address</strong>
                        <p>{profile.email}</p>

                        <strong>Phone Number</strong>
                        <p>{profile.phoneNumber}</p>
                      </div>

                      <div>
                        <div className="user-avatar">
                          {(profile?.fullName || "C")
                            .charAt(0)
                            .toUpperCase()}
                        </div>
                      </div>
                    </div>
                  )}

                {/* Edit Profile Form */}
                {!profileLoading && isEditingProfile && (
                  <form
                    className="deposit-form profile-edit-form"
                    onSubmit={handleProfileUpdate}
                  >
                    <h3>Edit Your Details</h3>

                    <label htmlFor="profileName">Full Name</label>
                    <input
                      id="profileName"
                      type="text"
                      value={profileName}
                      onChange={(event) =>
                        setProfileName(event.target.value)
                      }
                      minLength="2"
                      maxLength="100"
                      required
                    />

                    <label htmlFor="profileEmail">Email Address</label>
                    <input
                      id="profileEmail"
                      type="email"
                      value={profile?.email || ""}
                      disabled
                    />

                    <label htmlFor="profilePhone">Phone Number</label>
                    <input
                      id="profilePhone"
                      type="tel"
                      value={profilePhone}
                      onChange={(event) =>
                        setProfilePhone(event.target.value)
                      }
                      maxLength="10"
                      pattern="[0-9]{10}"
                      required
                    />

                    <div className="profile-actions">
                      <button
                        type="submit"
                        disabled={profileSaving}
                      >
                        {profileSaving ? "Saving..." : "Save Changes"}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setIsEditingProfile(false);
                          setProfileName(profile?.fullName || "");
                          setProfilePhone(profile?.phoneNumber || "");
                          setProfileError("");
                          setProfileMessage("");
                        }}
                        disabled={profileSaving}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </section>

              {/* Change Password */}
              <section
                className="dashboard-section"
                id="change-password"
              >
                <div className="section-heading">
                  <h2>Change Password</h2>

                  <button
                    className="create-account-button"
                    onClick={() => {
                      setShowChangePasswordForm(!showChangePasswordForm);
                      setCurrentPassword("");
                      setNewPassword("");
                      setConfirmPassword("");
                      setPasswordMessage("");
                      setPasswordError("");
                    }}
                  >
                    {showChangePasswordForm
                      ? "Cancel"
                      : "Change Password"}
                  </button>
                </div>

                {showChangePasswordForm && (
                  <form
                    className="deposit-form"
                    onSubmit={handleChangePassword}
                  >
                    <h3>Update Your Password</h3>

                    <label htmlFor="currentPassword">
                      Current Password
                    </label>
                    <input
                      id="currentPassword"
                      type="password"
                      value={currentPassword}
                      onChange={(event) =>
                        setCurrentPassword(event.target.value)
                      }
                      required
                    />

                    <label htmlFor="newPassword">New Password</label>
                    <input
                      id="newPassword"
                      type="password"
                      value={newPassword}
                      onChange={(event) =>
                        setNewPassword(event.target.value)
                      }
                      minLength="8"
                      required
                    />

                    <label htmlFor="confirmPassword">
                      Confirm New Password
                    </label>
                    <input
                      id="confirmPassword"
                      type="password"
                      value={confirmPassword}
                      onChange={(event) =>
                        setConfirmPassword(event.target.value)
                      }
                      minLength="8"
                      required
                    />

                    {passwordError && (
                      <p className="account-error">{passwordError}</p>
                    )}

                    {passwordMessage && (
                      <p className="deposit-success">{passwordMessage}</p>
                    )}

                    <button
                      type="submit"
                      disabled={passwordSaving}
                    >
                      {passwordSaving ? "Updating..." : "Update Password"}
                    </button>
                  </form>
                )}
              </section>

            </div>

            {/* Dashboard Footer */}
            <footer className="dashboard-footer">
              © 2026 SecureBank. All rights reserved.
            </footer>

          </>
        )}

        {/* Deposit Page */}
        {currentPage === "/deposit" && (
          <section className="dashboard-section">

            <button
              type="button"
              className="create-account-button"
              onClick={() => navigate("/dashboard")}
            >
              ← Back to Dashboard
            </button>

            <form className="deposit-form" onSubmit={handleDeposit}>
              <h2>Deposit Money</h2>

              <label htmlFor="depositAccount">Select Account</label>

              <select
                id="depositAccount"
                value={selectedAccountId || accounts[0]?.id || ""}
                onChange={(event) =>
                  setSelectedAccountId(event.target.value)
                }
                required
              >
                <option value="" disabled>Select an account</option>

                {accounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.accountType} - {account.accountNumber}
                  </option>
                ))}
              </select>

              <label htmlFor="depositAmount">Deposit Amount (₹)</label>

              <input
                id="depositAmount"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="Enter deposit amount"
                value={depositAmount}
                onChange={(event) =>
                  setDepositAmount(event.target.value)
                }
                required
              />

              <button
                type="submit"
                disabled={depositing || accounts.length === 0}
              >
                {depositing ? "Processing..." : "Deposit Money"}
              </button>

              {depositMessage && (
                <p className="deposit-success">{depositMessage}</p>
              )}

              {depositError && (
                <p className="deposit-error">{depositError}</p>
              )}

              {accounts.length === 0 && !loading && (
                <p className="deposit-error">
                  Please create an account before depositing money.
                </p>
              )}
            </form>
          </section>
        )}

        {/* Withdrawal Page */}
        {currentPage === "/withdraw" && (
          <section className="dashboard-section">

            <button
              type="button"
              className="create-account-button"
              onClick={() => navigate("/dashboard")}
            >
              ← Back to Dashboard
            </button>

            <form className="deposit-form" onSubmit={handleWithdraw}>
              <h2>Withdraw Money</h2>

              <label htmlFor="withdrawAccount">Select Account</label>

              <select
                id="withdrawAccount"
                value={withdrawAccountId || accounts[0]?.id || ""}
                onChange={(event) =>
                  setWithdrawAccountId(event.target.value)
                }
                required
              >
                <option value="" disabled>Select an account</option>

                {accounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.accountType} - {account.accountNumber}
                    {" (Balance: ₹"}
                    {Number(account.balance).toLocaleString("en-IN")}
                    {")"}
                  </option>
                ))}
              </select>

              <label htmlFor="withdrawAmount">
                Withdrawal Amount (₹)
              </label>

              <input
                id="withdrawAmount"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="Enter withdrawal amount"
                value={withdrawAmount}
                onChange={(event) =>
                  setWithdrawAmount(event.target.value)
                }
                required
              />

              <button
                type="submit"
                disabled={withdrawing || accounts.length === 0}
              >
                {withdrawing ? "Processing..." : "Withdraw Money"}
              </button>

              {withdrawMessage && (
                <p className="deposit-success">{withdrawMessage}</p>
              )}

              {withdrawError && (
                <p className="deposit-error">{withdrawError}</p>
              )}

              {accounts.length === 0 && !loading && (
                <p className="deposit-error">
                  Please create an account before withdrawing money.
                </p>
              )}
            </form>
          </section>
        )}

        {/* Transfer Page */}
        {currentPage === "/transfer" && (
          <section className="dashboard-section">

            <button
              type="button"
              className="create-account-button"
              onClick={() => navigate("/dashboard")}
            >
              ← Back to Dashboard
            </button>

            <form className="deposit-form" onSubmit={handleTransfer}>
              <h2>Transfer Money</h2>

              <label htmlFor="transferSenderAccount">
                Select Sender Account
              </label>

              <select
                id="transferSenderAccount"
                value={transferSenderAccountId || accounts[0]?.id || ""}
                onChange={(event) =>
                  setTransferSenderAccountId(event.target.value)
                }
                required
              >
                <option value="" disabled>Select your account</option>

                {accounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.accountType} - {account.accountNumber}
                    {" (Balance: ₹"}
                    {Number(account.balance).toLocaleString("en-IN")}
                    {")"}
                  </option>
                ))}
              </select>

              <label htmlFor="receiverAccountNumber">
                Receiver Account Number
              </label>

              <input
                id="receiverAccountNumber"
                type="text"
                placeholder="Enter receiver account number"
                value={receiverAccountNumber}
                onChange={(event) =>
                  setReceiverAccountNumber(event.target.value)
                }
                required
              />

              <label htmlFor="transferAmount">
                Transfer Amount (₹)
              </label>

              <input
                id="transferAmount"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="Enter transfer amount"
                value={transferAmount}
                onChange={(event) =>
                  setTransferAmount(event.target.value)
                }
                required
              />

              <button
                type="submit"
                disabled={transferring || accounts.length === 0}
              >
                {transferring ? "Processing..." : "Transfer Money"}
              </button>

              {transferMessage && (
                <p className="deposit-success">{transferMessage}</p>
              )}

              {transferError && (
                <p className="deposit-error">{transferError}</p>
              )}

              {accounts.length === 0 && !loading && (
                <p className="deposit-error">
                  Please create an account before transferring money.
                </p>
              )}

              <small>
                Please verify the receiver account number before
                transferring money.
              </small>
            </form>
          </section>
        )}

        {/* Statement Page */}
        {currentPage === "/statement" && (
          <section className="dashboard-section transactions-section">

            <div className="section-heading">
              <h2>Account Statement</h2>

              <button
                type="button"
                className="create-account-button"
                onClick={downloadStatement}
                disabled={
                  transactionLoading ||
                  filteredTransactions.length === 0
                }
              >
                Download PDF
              </button>
            </div>

            <button
              type="button"
              className="create-account-button"
              onClick={() => navigate("/dashboard")}
            >
              ← Back to Dashboard
            </button>

            <div className="transaction-filters">

              <div>
                <label htmlFor="statementFilterType">
                  Transaction Type
                </label>

                <select
                  id="statementFilterType"
                  value={filterType}
                  onChange={(event) =>
                    setFilterType(event.target.value)
                  }
                >
                  <option value="ALL">All Transactions</option>
                  <option value="DEPOSIT">Deposits</option>
                  <option value="WITHDRAWAL">Withdrawals</option>
                  <option value="TRANSFER">Transfers</option>
                </select>
              </div>

              <div>
                <label htmlFor="statementFromDate">From Date</label>

                <input
                  id="statementFromDate"
                  type="date"
                  value={fromDate}
                  onChange={(event) =>
                    setFromDate(event.target.value)
                  }
                />
              </div>

              <div>
                <label htmlFor="statementToDate">To Date</label>

                <input
                  id="statementToDate"
                  type="date"
                  value={toDate}
                  onChange={(event) =>
                    setToDate(event.target.value)
                  }
                  min={fromDate || undefined}
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  setFilterType("ALL");
                  setFromDate("");
                  setToDate("");
                }}
              >
                Reset Filters
              </button>
            </div>

            {transactionLoading && (
              <p>Loading transactions...</p>
            )}

            {transactionError && (
              <p className="account-error">{transactionError}</p>
            )}

            {!transactionLoading &&
              !transactionError &&
              filteredTransactions.length === 0 && (
                <p>No transactions found for the selected filters.</p>
              )}

            {!transactionLoading &&
              !transactionError &&
              filteredTransactions.length > 0 && (
                <div className="transaction-table">

                  <div className="transaction-row transaction-header">
                    <span>Transaction</span>
                    <span>Date</span>
                    <span>Amount</span>
                    <span>Status</span>
                  </div>

                  {filteredTransactions.map((transaction) => {
                    const isDebit =
                      transaction.transactionType === "WITHDRAWAL" ||
                      transaction.transactionType === "TRANSFER_SENT";

                    return (
                      <div
                        className="transaction-row"
                        key={transaction.id}
                      >
                        <span>
                          {transaction.transactionType}
                          <small>{transaction.accountNumber}</small>
                        </span>

                        <span>
                          {new Date(
                            transaction.transactionDate
                          ).toLocaleDateString("en-IN")}
                        </span>

                        <span className={isDebit ? "debit" : "credit"}>
                          {isDebit ? "- " : "+ "}
                          ₹{Number(transaction.amount).toLocaleString(
                            "en-IN",
                            {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2
                            }
                          )}
                        </span>

                        <span className="completed">
                          {transaction.status}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
          </section>
        )}

      </main>
    </div>
  );
}

export default Dashboard;
