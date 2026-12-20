import { useEffect, useState } from "react";

import {
    getDashboardStats,
    getAllCustomers,
    blockCustomer,
    unblockCustomer,
    getAllAccounts,
    getAllTransactions,
    changeAdminPassword
} from "../services/adminService";

import "./AdminDashboard.css";


function AdminDashboard() {

    // ==============================
    // DASHBOARD STATES
    // ==============================

    const [stats, setStats] = useState({
        totalCustomers: 0,
        totalAccounts: 0,
        totalTransactions: 0
    });

    const [customers, setCustomers] = useState([]);
    const [accounts, setAccounts] = useState([]);
    const [transactions, setTransactions] = useState([]);


    // ==============================
    // CUSTOMER SEARCH AND FILTERS
    // ==============================

    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");


    // ==============================
    // ACCOUNT SEARCH AND FILTERS
    // ==============================

    const [accountSearch, setAccountSearch] = useState("");
    const [accountTypeFilter, setAccountTypeFilter] = useState("ALL");
    const [accountStatusFilter, setAccountStatusFilter] = useState("ALL");


    // ==============================
    // TRANSACTION SEARCH AND FILTERS
    // ==============================

    const [transactionSearch, setTransactionSearch] = useState("");
    const [transactionTypeFilter, setTransactionTypeFilter] = useState("ALL");
    const [transactionStatusFilter, setTransactionStatusFilter] = useState("ALL");


    // ==============================
    // SELECTED DETAILS
    // ==============================

    const [selectedCustomer, setSelectedCustomer] = useState(null);
    const [selectedAccount, setSelectedAccount] = useState(null);
    const [selectedTransaction, setSelectedTransaction] = useState(null);


    // ==============================
    // COMMON STATES
    // ==============================

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [activePage, setActivePage] = useState("Dashboard");


    // ==============================
    // CHANGE PASSWORD STATES
    // ==============================

    const [showPasswordModal, setShowPasswordModal] = useState(false);

    const [passwordData, setPasswordData] = useState({
        currentPassword: "",
        newPassword: "",
        confirmPassword: ""
    });

    const [passwordLoading, setPasswordLoading] = useState(false);
    const [passwordError, setPasswordError] = useState("");
    const [passwordSuccess, setPasswordSuccess] = useState("");
    const [showPasswords, setShowPasswords] = useState(false);


    // ==============================
    // ADMIN DETAILS
    // ==============================

    const admin = JSON.parse(
        localStorage.getItem("customer") || "{}"
    );


    // ==============================
    // LOAD DASHBOARD DATA
    // ==============================

    const loadDashboard = async () => {

        try {

            setError("");

            const [
                statsData,
                customerData,
                accountData,
                transactionData
            ] = await Promise.all([
                getDashboardStats(),
                getAllCustomers(),
                getAllAccounts(),
                getAllTransactions()
            ]);

            setStats(statsData);
            setCustomers(customerData);
            setAccounts(accountData);
            setTransactions(transactionData);

        } catch (err) {

            setError(
                err.message || "Unable to load dashboard data."
            );

        } finally {

            setLoading(false);

        }
    };


    useEffect(() => {
        loadDashboard();
    }, []);


    // ==============================
    // CUSTOMER SEARCH AND FILTER
    // ==============================

    const filteredCustomers = customers.filter((customer) => {

        const search = searchTerm.toLowerCase().trim();

        const matchesSearch =
            (customer.fullName || "").toLowerCase().includes(search) ||
            (customer.email || "").toLowerCase().includes(search) ||
            (customer.phoneNumber || "").toString().includes(search);

        const matchesStatus =
            statusFilter === "ALL" ||
            customer.status === statusFilter;

        return matchesSearch && matchesStatus;

    });


    // ==============================
    // ACCOUNT SEARCH AND FILTER
    // ==============================

    const filteredAccounts = accounts.filter((account) => {

        const search = accountSearch.toLowerCase().trim();

        const matchesSearch =
            (account.accountNumber || "").toLowerCase().includes(search) ||
            (account.customerName || "").toLowerCase().includes(search) ||
            (account.customerEmail || "").toLowerCase().includes(search);

        const matchesType =
            accountTypeFilter === "ALL" ||
            account.accountType === accountTypeFilter;

        const matchesStatus =
            accountStatusFilter === "ALL" ||
            account.status === accountStatusFilter;

        return matchesSearch && matchesType && matchesStatus;

    });


    // ==============================
    // TRANSACTION SEARCH AND FILTER
    // ==============================

    const filteredTransactions = transactions.filter((transaction) => {

        const search = transactionSearch.toLowerCase().trim();

        const matchesSearch =
            (transaction.id || "").toString().includes(search) ||
            (transaction.accountNumber || "").toLowerCase().includes(search) ||
            (transaction.customerName || "").toLowerCase().includes(search) ||
            (transaction.customerEmail || "").toLowerCase().includes(search);

        const matchesType =
            transactionTypeFilter === "ALL" ||
            transaction.transactionType === transactionTypeFilter;

        const matchesStatus =
            transactionStatusFilter === "ALL" ||
            transaction.status === transactionStatusFilter;

        return matchesSearch && matchesType && matchesStatus;

    });


    // ==============================
    // TRANSACTION SUMMARY
    // ==============================

    const totalDeposits = transactions.filter(
        (transaction) => transaction.transactionType === "DEPOSIT"
    ).length;

    const totalWithdrawals = transactions.filter(
        (transaction) => transaction.transactionType === "WITHDRAWAL"
    ).length;

    const totalTransfers = transactions.filter(
        (transaction) =>
            transaction.transactionType === "TRANSFER_SENT" ||
            transaction.transactionType === "TRANSFER_RECEIVED"
    ).length;

    const totalSuccessfulTransactions = transactions.filter(
        (transaction) => transaction.status === "SUCCESS"
    ).length;


    // ==============================
    // BLOCK OR UNBLOCK CUSTOMER
    // ==============================

    const handleCustomerStatus = async (customer) => {

        const action =
            customer.status === "ACTIVE" ? "block" : "unblock";

        const confirmed = window.confirm(
            `Are you sure you want to ${action} ${customer.fullName}?`
        );

        if (!confirmed) return;

        try {

            if (action === "block") {
                await blockCustomer(customer.id);
            } else {
                await unblockCustomer(customer.id);
            }

            await loadDashboard();

            setSelectedCustomer((current) => {

                if (!current || current.id !== customer.id) {
                    return current;
                }

                return {
                    ...current,
                    status: action === "block" ? "BLOCKED" : "ACTIVE"
                };

            });

            alert(`Customer ${action}ed successfully.`);

        } catch (err) {

            alert(
                err.message || "Unable to update customer status."
            );

        }
    };


    // ==============================
    // CHANGE ADMIN PASSWORD
    // ==============================

    const handleChangePassword = async (e) => {

        e.preventDefault();

        setPasswordError("");
        setPasswordSuccess("");

        if (
            !passwordData.currentPassword ||
            !passwordData.newPassword ||
            !passwordData.confirmPassword
        ) {

            setPasswordError(
                "Please fill in all password fields."
            );

            return;
        }

        if (passwordData.newPassword.length < 8) {

            setPasswordError(
                "New password must contain at least 8 characters."
            );

            return;
        }

        if (
            passwordData.newPassword !== passwordData.confirmPassword
        ) {

            setPasswordError(
                "New password and confirm password do not match."
            );

            return;
        }

        if (
            passwordData.currentPassword === passwordData.newPassword
        ) {

            setPasswordError(
                "New password must be different from current password."
            );

            return;
        }

        try {

            setPasswordLoading(true);

            const response = await changeAdminPassword(passwordData);

            setPasswordSuccess(
                response.message || "Password changed successfully!"
            );

            setPasswordData({
                currentPassword: "",
                newPassword: "",
                confirmPassword: ""
            });

        } catch (err) {

            setPasswordError(
                err.message || "Unable to change password. Please try again."
            );

        } finally {

            setPasswordLoading(false);

        }
    };


    // ==============================
    // LOGOUT
    // ==============================

    const handleLogout = () => {

        localStorage.removeItem("token");
        localStorage.removeItem("customer");

        window.location.replace("/");

    };


    // ==============================
    // SIDEBAR NAVIGATION
    // ==============================

    const navigateSection = (page, sectionId) => {

        setActivePage(page);

        document.getElementById(sectionId)?.scrollIntoView({
            behavior: "smooth"
        });

    };


    // ==============================
    // LOADING SCREEN
    // ==============================

    if (loading) {

        return (
            <div className="admin-loading">
                Loading SecureBank Admin Dashboard...
            </div>
        );

    }


    // ==============================
    // MAIN DASHBOARD
    // ==============================

    return (

        <div className="admin-layout">
                        {/* SIDEBAR */}

            <aside className="admin-sidebar">

                <div className="sidebar-brand">
                    <h2>Secure<span>Bank</span></h2>
                    <p>ADMINISTRATION</p>
                </div>

                <div className="sidebar-profile">

                    <div className="admin-avatar">
                        {admin.fullName?.charAt(0) || "A"}
                    </div>

                    <div>
                        <h4>{admin.fullName || "Administrator"}</h4>
                        <p>System Admin</p>
                    </div>

                </div>

                <nav className="sidebar-navigation">

                    <p className="nav-heading">MAIN MENU</p>

                    <button
                        className={`sidebar-link ${
                            activePage === "Dashboard" ? "active" : ""
                        }`}
                        onClick={() =>
                            navigateSection("Dashboard", "overview")
                        }
                    >
                        <span>▦</span>
                        Dashboard
                    </button>

                    <button
                        className={`sidebar-link ${
                            activePage === "Customers" ? "active" : ""
                        }`}
                        onClick={() =>
                            navigateSection("Customers", "customers")
                        }
                    >
                        <span>♙</span>
                        Customers
                    </button>

                    <p className="nav-heading">MORE MODULES</p>

                    <button
                        className={`sidebar-link ${
                            activePage === "Accounts" ? "active" : ""
                        }`}
                        onClick={() =>
                            navigateSection("Accounts", "accounts")
                        }
                    >
                        <span>▣</span>
                        Accounts
                    </button>

                    <button
                        className={`sidebar-link ${
                            activePage === "Transactions" ? "active" : ""
                        }`}
                        onClick={() =>
                            navigateSection("Transactions", "transactions")
                        }
                    >
                        <span>⇄</span>
                        Transactions
                    </button>

                    <button
                        className={`sidebar-link ${
                            activePage === "Settings" ? "active" : ""
                        }`}
                        onClick={() =>
                            navigateSection("Settings", "settings")
                        }
                    >
                        <span>⚙</span>
                        Settings
                    </button>
                    </nav>
                <button
                    className="sidebar-logout"
                    onClick={handleLogout}
                >
                    <span>↪</span> Logout
                </button>

            </aside>


            {/* MAIN CONTENT */}

            <main className="admin-content">

                <header className="admin-topbar">

                    <div>
                        <h2>{activePage}</h2>
                        <p>SecureBank Administration Panel</p>
                    </div>

                    <div className="topbar-right">

                        <span className="admin-role">ADMIN</span>

                        <div className="topbar-avatar">
                            {admin.fullName?.charAt(0) || "A"}
                        </div>

                    </div>

                </header>


                <div className="admin-main-content">

                    {error && (
                        <div className="admin-error">
                            {error}
                        </div>
                    )}


                    {/* ==============================
                        DASHBOARD OVERVIEW
                    ============================== */}

                    <section id="overview">

                        <div className="welcome-section">

                            <div>
                                <h1>
                                    Welcome back, {admin.fullName || "Admin"}!
                                </h1>

                                <p>
                                    Here's what's happening with your bank today.
                                </p>
                            </div>

                            <button
                                className="refresh-button"
                                onClick={loadDashboard}
                            >
                                ↻ Refresh Data
                            </button>

                        </div>


                        <div className="admin-stats">

                            <div className="stat-card customers-card">

                                <div className="stat-icon">♙</div>

                                <div>
                                    <p>Total Customers</p>
                                    <h2>{stats.totalCustomers}</h2>
                                </div>

                                <span className="stat-description">
                                    Registered customers
                                </span>

                            </div>


                            <div className="stat-card accounts-card">

                                <div className="stat-icon">▣</div>

                                <div>
                                    <p>Total Accounts</p>
                                    <h2>{stats.totalAccounts}</h2>
                                </div>

                                <span className="stat-description">
                                    Bank accounts
                                </span>

                            </div>


                            <div className="stat-card transactions-card">

                                <div className="stat-icon">⇄</div>

                                <div>
                                    <p>Total Transactions</p>
                                    <h2>{stats.totalTransactions}</h2>
                                </div>

                                <span className="stat-description">
                                    Recorded transactions
                                </span>

                            </div>

                        </div>

                    </section>



                    {/* ==============================
                        CUSTOMER MANAGEMENT
                    ============================== */}

                    <section
                        id="customers"
                        className="customer-section"
                    >

                        <div className="section-heading">

                            <div>
                                <h2>Customer Management</h2>

                                <p>
                                    View and manage registered customers.
                                </p>
                            </div>

                            <span className="customer-count">
                                {filteredCustomers.length} of {customers.length} Customers
                            </span>

                        </div>


                        {/* CUSTOMER SEARCH */}

                        <div className="customer-controls">

                            <div className="customer-search">

                                <span>⌕</span>

                                <input
                                    type="text"
                                    placeholder="Search by name, email or phone..."
                                    value={searchTerm}
                                    onChange={(e) =>
                                        setSearchTerm(e.target.value)
                                    }
                                />

                            </div>


                            <div className="customer-filter">

                                <label htmlFor="statusFilter">
                                    Filter by Status
                                </label>

                                <select
                                    id="statusFilter"
                                    value={statusFilter}
                                    onChange={(e) =>
                                        setStatusFilter(e.target.value)
                                    }
                                >
                                    <option value="ALL">All Customers</option>
                                    <option value="ACTIVE">Active</option>
                                    <option value="BLOCKED">Blocked</option>
                                </select>

                            </div>

                        </div>


                        {/* CUSTOMER TABLE */}

                        <div className="customer-table-wrapper">

                            <table className="customer-table">

                                <thead>
                                    <tr>
                                        <th>ID</th>
                                        <th>Full Name</th>
                                        <th>Email Address</th>
                                        <th>Phone Number</th>
                                        <th>Status</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>


                                <tbody>

                                    {filteredCustomers.length === 0 ? (

                                        <tr>
                                            <td colSpan="6" className="empty-row">
                                                No customers found.
                                            </td>
                                        </tr>

                                    ) : (

                                        filteredCustomers.map((customer) => (

                                            <tr key={customer.id}>

                                                <td>#{customer.id}</td>

                                                <td className="customer-name">
                                                    {customer.fullName}
                                                </td>

                                                <td>{customer.email}</td>

                                                <td>{customer.phoneNumber}</td>

                                                <td>
                                                    <span
                                                        className={`status-badge ${
                                                            (customer.status || "").toLowerCase()
                                                        }`}
                                                    >
                                                        {customer.status}
                                                    </span>
                                                </td>

                                                <td>

                                                    <div className="customer-actions">

                                                        <button
                                                            className="view-btn"
                                                            onClick={() =>
                                                                setSelectedCustomer(customer)
                                                            }
                                                        >
                                                            View
                                                        </button>


                                                        <button
                                                            className={
                                                                customer.status === "ACTIVE"
                                                                    ? "block-btn"
                                                                    : "unblock-btn"
                                                            }
                                                            onClick={() =>
                                                                handleCustomerStatus(customer)
                                                            }
                                                        >
                                                            {customer.status === "ACTIVE"
                                                                ? "Block"
                                                                : "Unblock"}
                                                        </button>

                                                    </div>

                                                </td>

                                            </tr>

                                        ))

                                    )}

                                </tbody>

                            </table>

                        </div>

                    </section>
                                        {/* ==============================
                        ACCOUNTS MANAGEMENT
                    ============================== */}

                    <section
                        id="accounts"
                        className="customer-section accounts-section"
                    >

                        <div className="section-heading">

                            <div>
                                <h2>Accounts Management</h2>
                                <p>
                                    View and monitor all bank accounts.
                                </p>
                            </div>

                            <span className="customer-count">
                                {filteredAccounts.length} of {accounts.length} Accounts
                            </span>

                        </div>


                        {/* ACCOUNT SUMMARY */}

                        <div className="account-summary">

                            <div className="account-summary-card">
                                <span>Total Accounts</span>
                                <h2>{accounts.length}</h2>
                            </div>

                            <div className="account-summary-card">
                                <span>Savings Accounts</span>
                                <h2>
                                    {
                                        accounts.filter(
                                            (a) => a.accountType === "SAVINGS"
                                        ).length
                                    }
                                </h2>
                            </div>

                            <div className="account-summary-card">
                                <span>Current Accounts</span>
                                <h2>
                                    {
                                        accounts.filter(
                                            (a) => a.accountType === "CURRENT"
                                        ).length
                                    }
                                </h2>
                            </div>

                            <div className="account-summary-card">
                                <span>Total Balance</span>
                                <h2>
                                    ₹{accounts.reduce(
                                        (total, account) =>
                                            total + Number(account.balance || 0),
                                        0
                                    ).toLocaleString("en-IN", {
                                        minimumFractionDigits: 2,
                                        maximumFractionDigits: 2
                                    })}
                                </h2>
                            </div>

                        </div>


                        {/* ACCOUNT SEARCH AND FILTERS */}

                        <div className="customer-controls">

                            <div className="customer-search">

                                <span>⌕</span>

                                <input
                                    type="text"
                                    placeholder="Search account number or customer..."
                                    value={accountSearch}
                                    onChange={(e) =>
                                        setAccountSearch(e.target.value)
                                    }
                                />

                            </div>


                            <div className="customer-filter">

                                <label htmlFor="accountTypeFilter">
                                    Account Type
                                </label>

                                <select
                                    id="accountTypeFilter"
                                    value={accountTypeFilter}
                                    onChange={(e) =>
                                        setAccountTypeFilter(e.target.value)
                                    }
                                >
                                    <option value="ALL">All Types</option>
                                    <option value="SAVINGS">Savings</option>
                                    <option value="CURRENT">Current</option>
                                </select>

                            </div>


                            <div className="customer-filter">

                                <label htmlFor="accountStatusFilter">
                                    Status
                                </label>

                                <select
                                    id="accountStatusFilter"
                                    value={accountStatusFilter}
                                    onChange={(e) =>
                                        setAccountStatusFilter(e.target.value)
                                    }
                                >
                                    <option value="ALL">All Status</option>
                                    <option value="ACTIVE">Active</option>
                                    <option value="BLOCKED">Blocked</option>
                                </select>

                            </div>

                        </div>


                        {/* ACCOUNTS TABLE */}

                        <div className="customer-table-wrapper">

                            <table className="customer-table account-table">

                                <thead>
                                    <tr>
                                        <th>ID</th>
                                        <th>Account Number</th>
                                        <th>Customer Name</th>
                                        <th>Account Type</th>
                                        <th>Balance</th>
                                        <th>Status</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>

                                <tbody>

                                    {filteredAccounts.length === 0 ? (

                                        <tr>
                                            <td colSpan="7" className="empty-row">
                                                No bank accounts found.
                                            </td>
                                        </tr>

                                    ) : (

                                        filteredAccounts.map((account) => (

                                            <tr key={account.id}>

                                                <td>#{account.id}</td>

                                                <td className="account-number">
                                                    {account.accountNumber}
                                                </td>

                                                <td className="customer-name">
                                                    {account.customerName}
                                                </td>

                                                <td>
                                                    <span className="account-type-badge">
                                                        {account.accountType}
                                                    </span>
                                                </td>

                                                <td className="account-balance">
                                                    ₹{Number(
                                                        account.balance || 0
                                                    ).toLocaleString("en-IN", {
                                                        minimumFractionDigits: 2,
                                                        maximumFractionDigits: 2
                                                    })}
                                                </td>

                                                <td>
                                                    <span
                                                        className={`status-badge ${
                                                            (account.status || "").toLowerCase()
                                                        }`}
                                                    >
                                                        {account.status}
                                                    </span>
                                                </td>

                                                <td>
                                                    <button
                                                        className="view-btn"
                                                        onClick={() =>
                                                            setSelectedAccount(account)
                                                        }
                                                    >
                                                        View
                                                    </button>
                                                </td>

                                            </tr>

                                        ))

                                    )}

                                </tbody>

                            </table>

                        </div>

                    </section>



                    {/* ==============================
                        TRANSACTIONS MANAGEMENT
                    ============================== */}

                    <section
                        id="transactions"
                        className="customer-section transactions-section"
                    >

                        <div className="section-heading">

                            <div>
                                <h2>Transactions Management</h2>
                                <p>
                                    Monitor all deposits, withdrawals and transfers.
                                </p>
                            </div>

                            <span className="customer-count">
                                {filteredTransactions.length} of {transactions.length} Transactions
                            </span>

                        </div>


                        {/* TRANSACTION SUMMARY CARDS */}

                        <div className="account-summary transaction-summary">

                            <div className="account-summary-card">
                                <span>Total Transactions</span>
                                <h2>{transactions.length}</h2>
                            </div>

                            <div className="account-summary-card">
                                <span>Successful Transactions</span>
                                <h2>{totalSuccessfulTransactions}</h2>
                            </div>

                            <div className="account-summary-card">
                                <span>Total Deposits</span>
                                <h2>{totalDeposits}</h2>
                            </div>

                            <div className="account-summary-card">
                                <span>Total Withdrawals</span>
                                <h2>{totalWithdrawals}</h2>
                            </div>

                            <div className="account-summary-card">
                                <span>Transfer Records</span>
                                <h2>{totalTransfers}</h2>
                            </div>

                        </div>


                        {/* TRANSACTION SEARCH AND FILTERS */}

                        <div className="customer-controls">

                            <div className="customer-search">

                                <span>⌕</span>

                                <input
                                    type="text"
                                    placeholder="Search transaction ID, account number or customer..."
                                    value={transactionSearch}
                                    onChange={(e) =>
                                        setTransactionSearch(e.target.value)
                                    }
                                />

                            </div>


                            <div className="customer-filter">

                                <label htmlFor="transactionTypeFilter">
                                    Transaction Type
                                </label>

                                <select
                                    id="transactionTypeFilter"
                                    value={transactionTypeFilter}
                                    onChange={(e) =>
                                        setTransactionTypeFilter(e.target.value)
                                    }
                                >
                                    <option value="ALL">All Types</option>
                                    <option value="DEPOSIT">Deposit</option>
                                    <option value="WITHDRAWAL">Withdrawal</option>
                                    <option value="TRANSFER_SENT">Transfer Sent</option>
                                    <option value="TRANSFER_RECEIVED">Transfer Received</option>
                                </select>

                            </div>


                            <div className="customer-filter">

                                <label htmlFor="transactionStatusFilter">
                                    Status
                                </label>

                                <select
                                    id="transactionStatusFilter"
                                    value={transactionStatusFilter}
                                    onChange={(e) =>
                                        setTransactionStatusFilter(e.target.value)
                                    }
                                >
                                    <option value="ALL">All Status</option>
                                    <option value="SUCCESS">Success</option>
                                    <option value="FAILED">Failed</option>
                                    <option value="PENDING">Pending</option>
                                </select>

                            </div>

                        </div>


                        {/* TRANSACTION TABLE */}

                        <div className="customer-table-wrapper">

                            <table className="customer-table transaction-table">

                                <thead>
                                    <tr>
                                        <th>ID</th>
                                        <th>Transaction Type</th>
                                        <th>Account Number</th>
                                        <th>Customer Name</th>
                                        <th>Amount</th>
                                        <th>Date</th>
                                        <th>Status</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>

                                <tbody>

                                    {filteredTransactions.length === 0 ? (

                                        <tr>
                                            <td colSpan="8" className="empty-row">
                                                No transactions found.
                                            </td>
                                        </tr>

                                    ) : (

                                        filteredTransactions.map((transaction) => (

                                            <tr key={transaction.id}>

                                                <td>#{transaction.id}</td>

                                                <td>
                                                    <span
                                                        className={`transaction-type-badge ${
                                                            (transaction.transactionType || "").toLowerCase()
                                                        }`}
                                                    >
                                                        {(transaction.transactionType || "")
                                                            .replaceAll("_", " ")}
                                                    </span>
                                                </td>

                                                <td className="account-number">
                                                    {transaction.accountNumber}
                                                </td>

                                                <td className="customer-name">
                                                    {transaction.customerName}
                                                </td>

                                                <td className="account-balance">
                                                    ₹{Number(
                                                        transaction.amount || 0
                                                    ).toLocaleString("en-IN", {
                                                        minimumFractionDigits: 2,
                                                        maximumFractionDigits: 2
                                                    })}
                                                </td>

                                                <td>
                                                    {transaction.transactionDate
                                                        ? new Date(
                                                            transaction.transactionDate
                                                        ).toLocaleString("en-IN")
                                                        : "N/A"}
                                                </td>

                                                <td>
                                                    <span
                                                        className={`status-badge ${
                                                            (transaction.status || "").toLowerCase()
                                                        }`}
                                                    >
                                                        {transaction.status}
                                                    </span>
                                                </td>

                                                <td>
                                                    <button
                                                        className="view-btn"
                                                        onClick={() =>
                                                            setSelectedTransaction(transaction)
                                                        }
                                                    >
                                                        View
                                                    </button>
                                                </td>

                                            </tr>

                                        ))

                                    )}

                                </tbody>

                            </table>

                        </div>

                    </section>
                                        {/* ==============================
                        SETTINGS MODULE
                    ============================== */}

                    <section
                        id="settings"
                        className="customer-section settings-section"
                    >

                        <div className="section-heading">

                            <div>
                                <h2>Admin Settings</h2>
                                <p>
                                    Manage your administrator profile and security.
                                </p>
                            </div>

                        </div>


                        {/* ADMINISTRATOR PROFILE */}

                        <div className="settings-card">

                            <h3>Administrator Profile</h3>

                            <div className="settings-profile">

                                <div className="settings-avatar">
                                    {admin.fullName?.charAt(0) || "A"}
                                </div>

                                <div>
                                    <h3>
                                        {admin.fullName || "Administrator"}
                                    </h3>

                                    <p>
                                        {admin.email || "Email not available"}
                                    </p>

                                    <span className="admin-role">
                                        SYSTEM ADMIN
                                    </span>
                                </div>

                            </div>


                            <div className="customer-details-grid">

                                <div className="detail-item">
                                    <label>Full Name</label>
                                    <p>{admin.fullName || "N/A"}</p>
                                </div>

                                <div className="detail-item">
                                    <label>Email Address</label>
                                    <p>{admin.email || "N/A"}</p>
                                </div>

                                <div className="detail-item">
                                    <label>Role</label>
                                    <p>{admin.role || "ADMIN"}</p>
                                </div>

                            </div>

                        </div>


                        {/* ACCOUNT SECURITY */}

                        <div className="settings-card">

                            <h3>Account Security</h3>

                            <p>
                                Your administrator account is protected by
                                SecureBank authentication.
                            </p>

                            <div className="security-row">

                                <div>
                                    <strong>Password</strong>
                                    <p>
                                        Change your administrator password.
                                    </p>
                                </div>

                                <span className="security-status">
                                    Protected
                                </span>

                            </div>


                            {/* UPDATED CHANGE PASSWORD BUTTON */}

                            <button
                                className="refresh-button"
                                onClick={() => {
                                    setPasswordError("");
                                    setPasswordSuccess("");

                                    setPasswordData({
                                        currentPassword: "",
                                        newPassword: "",
                                        confirmPassword: ""
                                    });

                                    setShowPasswords(false);
                                    setShowPasswordModal(true);
                                }}
                            >
                                Change Password
                            </button>

                        </div>

                    </section>



                    {/* ==============================
                        FOOTER
                    ============================== */}

                    <footer className="admin-footer">
                        © 2026 SecureBank. All rights reserved.
                    </footer>

                </div>

            </main>



            {/* ==============================
                CUSTOMER DETAILS POPUP
            ============================== */}

            {selectedCustomer && (

                <div
                    className="customer-modal-overlay"
                    onClick={() => setSelectedCustomer(null)}
                >

                    <div
                        className="customer-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="customer-modal-title"
                        onClick={(e) => e.stopPropagation()}
                    >

                        <div className="modal-header">

                            <div>
                                <h2 id="customer-modal-title">
                                    Customer Details
                                </h2>

                                <p>
                                    SecureBank Customer Information
                                </p>
                            </div>

                            <button
                                className="modal-close"
                                onClick={() => setSelectedCustomer(null)}
                            >
                                ×
                            </button>

                        </div>


                        <div className="modal-profile">

                            <div className="modal-avatar">
                                {selectedCustomer.fullName?.charAt(0) || "C"}
                            </div>

                            <div>
                                <h3>{selectedCustomer.fullName}</h3>
                                <p>
                                    Customer ID: #{selectedCustomer.id}
                                </p>
                            </div>

                        </div>


                        <div className="customer-details-grid">

                            <div className="detail-item">
                                <label>Full Name</label>
                                <p>
                                    {selectedCustomer.fullName || "N/A"}
                                </p>
                            </div>

                            <div className="detail-item">
                                <label>Email Address</label>
                                <p>
                                    {selectedCustomer.email || "N/A"}
                                </p>
                            </div>

                            <div className="detail-item">
                                <label>Phone Number</label>
                                <p>
                                    {selectedCustomer.phoneNumber || "N/A"}
                                </p>
                            </div>

                            <div className="detail-item">
                                <label>Customer Role</label>
                                <p>
                                    {selectedCustomer.role || "CUSTOMER"}
                                </p>
                            </div>

                            <div className="detail-item">
                                <label>Account Status</label>

                                <span
                                    className={`status-badge ${
                                        (selectedCustomer.status || "").toLowerCase()
                                    }`}
                                >
                                    {selectedCustomer.status || "UNKNOWN"}
                                </span>
                            </div>

                            <div className="detail-item">
                                <label>Customer ID</label>
                                <p>#{selectedCustomer.id}</p>
                            </div>

                        </div>


                        <div className="modal-footer">

                            <button
                                onClick={() => setSelectedCustomer(null)}
                            >
                                Close
                            </button>

                        </div>

                    </div>

                </div>

            )}



            {/* ==============================
                ACCOUNT DETAILS POPUP
            ============================== */}

            {selectedAccount && (

                <div
                    className="customer-modal-overlay"
                    onClick={() => setSelectedAccount(null)}
                >

                    <div
                        className="customer-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="account-modal-title"
                        onClick={(e) => e.stopPropagation()}
                    >

                        <div className="modal-header">

                            <div>
                                <h2 id="account-modal-title">
                                    Account Details
                                </h2>

                                <p>
                                    SecureBank Account Information
                                </p>
                            </div>

                            <button
                                className="modal-close"
                                onClick={() => setSelectedAccount(null)}
                            >
                                ×
                            </button>

                        </div>


                        <div className="modal-profile">

                            <div className="modal-avatar">
                                ▣
                            </div>

                            <div>
                                <h3>
                                    {selectedAccount.accountType} Account
                                </h3>

                                <p>
                                    Account ID: #{selectedAccount.id}
                                </p>
                            </div>

                        </div>


                        <div className="customer-details-grid">

                            <div className="detail-item">
                                <label>Account Number</label>
                                <p>{selectedAccount.accountNumber}</p>
                            </div>

                            <div className="detail-item">
                                <label>Account Type</label>
                                <p>{selectedAccount.accountType}</p>
                            </div>

                            <div className="detail-item">
                                <label>Customer Name</label>
                                <p>{selectedAccount.customerName}</p>
                            </div>

                            <div className="detail-item">
                                <label>Customer Email</label>
                                <p>{selectedAccount.customerEmail}</p>
                            </div>

                            <div className="detail-item">
                                <label>Customer ID</label>
                                <p>#{selectedAccount.customerId}</p>
                            </div>

                            <div className="detail-item">
                                <label>Current Balance</label>

                                <p>
                                    ₹{Number(
                                        selectedAccount.balance || 0
                                    ).toLocaleString("en-IN", {
                                        minimumFractionDigits: 2,
                                        maximumFractionDigits: 2
                                    })}
                                </p>
                            </div>

                            <div className="detail-item">
                                <label>Account Status</label>

                                <span
                                    className={`status-badge ${
                                        (selectedAccount.status || "").toLowerCase()
                                    }`}
                                >
                                    {selectedAccount.status}
                                </span>
                            </div>

                            <div className="detail-item">
                                <label>Created At</label>

                                <p>
                                    {selectedAccount.createdAt
                                        ? new Date(
                                            selectedAccount.createdAt
                                        ).toLocaleString("en-IN")
                                        : "N/A"}
                                </p>
                            </div>

                        </div>


                        <div className="modal-footer">

                            <button
                                onClick={() => setSelectedAccount(null)}
                            >
                                Close
                            </button>

                        </div>

                    </div>

                </div>

            )}



            {/* ==============================
                TRANSACTION DETAILS POPUP
            ============================== */}

            {selectedTransaction && (

                <div
                    className="customer-modal-overlay"
                    onClick={() => setSelectedTransaction(null)}
                >

                    <div
                        className="customer-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="transaction-modal-title"
                        onClick={(e) => e.stopPropagation()}
                    >

                        <div className="modal-header">

                            <div>
                                <h2 id="transaction-modal-title">
                                    Transaction Details
                                </h2>

                                <p>
                                    SecureBank Transaction Information
                                </p>
                            </div>

                            <button
                                className="modal-close"
                                onClick={() => setSelectedTransaction(null)}
                            >
                                ×
                            </button>

                        </div>


                        <div className="modal-profile">

                            <div className="modal-avatar">
                                ⇄
                            </div>

                            <div>
                                <h3>
                                    {(selectedTransaction.transactionType || "")
                                        .replaceAll("_", " ")}
                                </h3>

                                <p>
                                    Transaction ID: #{selectedTransaction.id}
                                </p>
                            </div>

                        </div>


                        <div className="customer-details-grid">

                            <div className="detail-item">
                                <label>Transaction ID</label>
                                <p>#{selectedTransaction.id}</p>
                            </div>

                            <div className="detail-item">
                                <label>Transaction Type</label>

                                <p>
                                    {(selectedTransaction.transactionType || "")
                                        .replaceAll("_", " ")}
                                </p>
                            </div>

                            <div className="detail-item">
                                <label>Transaction Amount</label>

                                <p>
                                    ₹{Number(
                                        selectedTransaction.amount || 0
                                    ).toLocaleString("en-IN", {
                                        minimumFractionDigits: 2,
                                        maximumFractionDigits: 2
                                    })}
                                </p>
                            </div>

                            <div className="detail-item">
                                <label>Transaction Status</label>

                                <span
                                    className={`status-badge ${
                                        (selectedTransaction.status || "").toLowerCase()
                                    }`}
                                >
                                    {selectedTransaction.status}
                                </span>
                            </div>

                            <div className="detail-item">
                                <label>Account Number</label>
                                <p>{selectedTransaction.accountNumber}</p>
                            </div>

                            <div className="detail-item">
                                <label>Account ID</label>
                                <p>#{selectedTransaction.accountId}</p>
                            </div>

                            <div className="detail-item">
                                <label>Customer Name</label>
                                <p>{selectedTransaction.customerName}</p>
                            </div>

                            <div className="detail-item">
                                <label>Customer Email</label>
                                <p>{selectedTransaction.customerEmail}</p>
                            </div>

                            <div className="detail-item">
                                <label>Customer ID</label>
                                <p>#{selectedTransaction.customerId}</p>
                            </div>

                            <div className="detail-item">
                                <label>Transaction Date</label>

                                <p>
                                    {selectedTransaction.transactionDate
                                        ? new Date(
                                            selectedTransaction.transactionDate
                                        ).toLocaleString("en-IN")
                                        : "N/A"}
                                </p>
                            </div>

                        </div>


                        <div className="modal-footer">

                            <button
                                onClick={() => setSelectedTransaction(null)}
                            >
                                Close
                            </button>

                        </div>

                    </div>

                </div>

            )}
                        {/* ==============================
                CHANGE PASSWORD POPUP
            ============================== */}

            {showPasswordModal && (

                <div
                    className="customer-modal-overlay"
                    onClick={() => {
                        if (!passwordLoading) {
                            setShowPasswordModal(false);
                        }
                    }}
                >

                    <div
                        className="customer-modal password-modal"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="password-modal-title"
                        onClick={(e) => e.stopPropagation()}
                    >

                        {/* MODAL HEADER */}

                        <div className="modal-header">

                            <div>
                                <h2 id="password-modal-title">
                                    Change Password
                                </h2>

                                <p>
                                    Secure your administrator account
                                </p>
                            </div>

                            <button
                                className="modal-close"
                                type="button"
                                disabled={passwordLoading}
                                onClick={() => setShowPasswordModal(false)}
                            >
                                ×
                            </button>

                        </div>


                        {/* PASSWORD FORM */}

                        <form onSubmit={handleChangePassword}>

                            <div className="password-form-content">


                                {/* CURRENT PASSWORD */}

                                <div className="password-input-group">

                                    <label>Current Password</label>

                                    <input
                                        type={showPasswords ? "text" : "password"}
                                        value={passwordData.currentPassword}
                                        onChange={(e) =>
                                            setPasswordData({
                                                ...passwordData,
                                                currentPassword: e.target.value
                                            })
                                        }
                                        placeholder="Enter current password"
                                        autoComplete="current-password"
                                        required
                                    />

                                </div>


                                {/* NEW PASSWORD */}

                                <div className="password-input-group">

                                    <label>New Password</label>

                                    <input
                                        type={showPasswords ? "text" : "password"}
                                        value={passwordData.newPassword}
                                        onChange={(e) =>
                                            setPasswordData({
                                                ...passwordData,
                                                newPassword: e.target.value
                                            })
                                        }
                                        placeholder="Enter new password"
                                        autoComplete="new-password"
                                        minLength={8}
                                        required
                                    />

                                </div>


                                {/* CONFIRM PASSWORD */}

                                <div className="password-input-group">

                                    <label>Confirm New Password</label>

                                    <input
                                        type={showPasswords ? "text" : "password"}
                                        value={passwordData.confirmPassword}
                                        onChange={(e) =>
                                            setPasswordData({
                                                ...passwordData,
                                                confirmPassword: e.target.value
                                            })
                                        }
                                        placeholder="Confirm new password"
                                        autoComplete="new-password"
                                        minLength={8}
                                        required
                                    />

                                </div>


                                {/* SHOW PASSWORD */}

                                <label className="show-password-option">

                                    <input
                                        type="checkbox"
                                        checked={showPasswords}
                                        onChange={(e) =>
                                            setShowPasswords(e.target.checked)
                                        }
                                    />

                                    Show passwords

                                </label>


                                <p className="password-hint">
                                    Use at least 8 characters for your new password.
                                </p>


                                {/* ERROR MESSAGE */}

                                {passwordError && (

                                    <div className="password-error">
                                        {passwordError}
                                    </div>

                                )}


                                {/* SUCCESS MESSAGE */}

                                {passwordSuccess && (

                                    <div className="password-success">
                                        {passwordSuccess}
                                    </div>

                                )}

                            </div>


                            {/* FORM BUTTONS */}

                            <div className="modal-footer password-modal-footer">

                                <button
                                    type="button"
                                    disabled={passwordLoading}
                                    onClick={() => setShowPasswordModal(false)}
                                >
                                    Cancel
                                </button>


                                <button
                                    type="submit"
                                    disabled={passwordLoading}
                                >
                                    {passwordLoading
                                        ? "Updating..."
                                        : "Update Password"}
                                </button>

                            </div>

                        </form>

                    </div>

                </div>

            )}


        </div>

    );

}

export default AdminDashboard;