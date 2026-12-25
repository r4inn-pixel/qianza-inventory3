
import { useState, useEffect, useCallback } from "react";
import { supabase } from "./lib/supabase";

import {
  LayoutDashboard,
  Warehouse,
  Package,
  ArrowDownToLine,
  ArrowUpFromLine,
  ClipboardList,
  FileBarChart,
  Menu,
  X,
  LogOut,
  UserRound,
  ChevronRight,
  Coffee,
  ChefHat,
  Utensils,
  Activity,
  Plus,
  RefreshCw,
  Trash2,
  Clock,
  CalendarDays,
  ArrowLeft,
  Printer,
} from "lucide-react";

import "./App.css";

// =====================================
// LOGO QIANZA
// =====================================

const QIANZA_LOGO = "/logo-qianza.png";

// =====================================
// MENU NAVIGASI
// =====================================

const menus = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "warehouse", label: "Stok Gudang", icon: Warehouse },
  { id: "incoming", label: "Barang Masuk", icon: ArrowDownToLine },
  { id: "outgoing", label: "Barang Keluar", icon: ArrowUpFromLine },
  { id: "history", label: "Riwayat Pengambilan", icon: ClipboardList },
  { id: "items", label: "Data Barang", icon: Package },
  { id: "reports", label: "Laporan", icon: FileBarChart },
];

// =====================================
// DEPARTEMEN
// =====================================

const departments = [
  {
    name: "Pastry",
    description: "Persediaan bahan pastry",
    icon: ChefHat,
  },
  {
    name: "Bar",
    description: "Persediaan minuman",
    icon: Coffee,
  },
  {
    name: "Kitchen",
    description: "Persediaan dapur",
    icon: ChefHat,
  },
  {
    name: "Server",
    description: "Persediaan pelayanan",
    icon: Utensils,
  },
];

// =====================================
// FORM DEFAULT
// =====================================

const initialForm = {
  item_name: "",
  category: "",
  quantity: "",
  unit: "pcs",
  department: "Pastry",
};

const initialTransactionForm = {
  item_id: "",
  quantity: "",
  person_name: "Administrator",
  notes: "",
};

// =====================================
// FORMAT DATA
// =====================================

function formatDate(date) {
  if (!date) return "-";

  return new Date(date).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function formatDateTime(date) {
  if (!date) return "-";

  return new Date(date).toLocaleString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function formatTime(date) {
  if (!date) return "-";

  return new Date(date).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function formatNumber(value) {
  return Number(value || 0).toLocaleString("id-ID", {
    maximumFractionDigits: 2,
  });
}

// =====================================
// APLIKASI UTAMA
// =====================================

function App() {
  const [activePage, setActivePage] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedDepartment, setSelectedDepartment] = useState("");

  const [items, setItems] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [databaseStatus, setDatabaseStatus] = useState("Memeriksa...");

  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);

  const [categories, setCategories] = useState([]);
  const [newCategory, setNewCategory] = useState("");
  const [showCategoryInput, setShowCategoryInput] = useState(false);
  const [categoryLoading, setCategoryLoading] = useState(false);

  const [transactionForm, setTransactionForm] = useState(
    initialTransactionForm
  );

  const [transactionSaving, setTransactionSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [filterDepartment, setFilterDepartment] = useState("Semua");

  // =====================================
  // MENGAMBIL DATA BARANG
  // =====================================

  const fetchItems = useCallback(async () => {
    const { data, error } = await supabase
      .from("warehouse_items")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Gagal mengambil barang:", error.message);
      setDatabaseStatus("Tidak terhubung");
      return;
    }

    setItems(data || []);
    setDatabaseStatus("Terhubung");
  }, []);

  // =====================================
  // MENGAMBIL KATEGORI
  // =====================================

  const fetchCategories = useCallback(async () => {
    const { data, error } = await supabase
      .from("inventory_categories")
      .select("*")
      .order("category_name", { ascending: true });

    if (error) {
      console.error("Gagal mengambil kategori:", error.message);
      return;
    }

    setCategories(data || []);
  }, []);

  // =====================================
  // MENGAMBIL SEMUA TRANSAKSI
  // =====================================

  const fetchTransactions = useCallback(async () => {
    const pageSize = 1000;
    let allTransactions = [];
    let from = 0;

    try {
      while (true) {
        const { data, error } = await supabase
          .from("inventory_transactions")
          .select("*")
          .order("created_at", { ascending: false })
          .range(from, from + pageSize - 1);

        if (error) {
          console.error("Gagal mengambil transaksi:", error.message);
          return;
        }

        allTransactions = allTransactions.concat(data || []);

        if (!data || data.length < pageSize) break;

        from += pageSize;
      }

      setTransactions(allTransactions);
    } catch (error) {
      console.error("Kesalahan mengambil transaksi:", error);
    }
  }, []);

  // =====================================
  // LOAD DATA DAN REALTIME
  // =====================================

  useEffect(() => {
    let active = true;

    async function loadData() {
      setLoading(true);

      await Promise.all([
        fetchItems(),
        fetchCategories(),
        fetchTransactions(),
      ]);

      if (active) setLoading(false);
    }

    loadData();

    const channel = supabase
      .channel("qianza-inventory-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "warehouse_items",
        },
        () => {
          if (active) fetchItems();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "inventory_categories",
        },
        () => {
          if (active) fetchCategories();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "inventory_transactions",
        },
        () => {
          if (active) fetchTransactions();
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [fetchItems, fetchCategories, fetchTransactions]);

  // =====================================
  // NAVIGASI DEPARTEMEN
  // =====================================

  function openDepartment(departmentName) {
    setSelectedDepartment(departmentName);
    setActivePage("department-stock");
    setMessage("");
  }

  function backToDashboard() {
    setActivePage("dashboard");
    setSelectedDepartment("");
    setMessage("");
  }

  // =====================================
  // FORM BARANG
  // =====================================

  function handleFormChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
      ...(name === "department" ? { category: "" } : {}),
    }));
  }

  // =====================================
  // TAMBAH KATEGORI
  // =====================================

  async function handleAddCategory() {
    const categoryName = newCategory.trim();

    if (!categoryName) {
      setMessage("Nama kategori harus diisi.");
      return;
    }

    setCategoryLoading(true);
    setMessage("");

    const { error } = await supabase
      .from("inventory_categories")
      .insert({
        department: form.department,
        category_name: categoryName,
      });

    setCategoryLoading(false);

    if (error) {
      setMessage(
        error.code === "23505"
          ? "Kategori tersebut sudah tersedia."
          : "Gagal menambahkan kategori: " + error.message
      );
      return;
    }

    await fetchCategories();

    setForm((previous) => ({
      ...previous,
      category: categoryName,
    }));

    setNewCategory("");
    setShowCategoryInput(false);
    setMessage("Kategori berhasil ditambahkan.");
  }

  // =====================================
  // PROSES TRANSAKSI
  // =====================================

  async function processTransaction({
    itemId,
    type,
    quantity,
    personName,
    notes,
  }) {
    const { error } = await supabase.rpc(
      "process_inventory_transaction",
      {
        p_item_id: itemId,
        p_transaction_type: type,
        p_quantity: Number(quantity),
        p_person_name: personName || "Administrator",
        p_notes: notes || null,
      }
    );

    if (error) {
      console.error("Transaksi gagal:", error.message);
      throw new Error(error.message);
    }

    await Promise.all([fetchItems(), fetchTransactions()]);
  }

  // =====================================
  // TAMBAH BARANG BARU
  // =====================================

  async function handleAddStock(event) {
    event.preventDefault();
    setMessage("");

    if (!form.item_name.trim()) {
      setMessage("Nama barang harus diisi.");
      return;
    }

    if (!form.category) {
      setMessage("Silakan pilih kategori barang.");
      return;
    }

    if (!form.quantity || Number(form.quantity) <= 0) {
      setMessage("Jumlah stok harus lebih dari 0.");
      return;
    }

    setSaving(true);

    const newItem = {
      item_name: form.item_name.trim(),
      category: form.category,
      quantity: 0,
      unit: form.unit.trim() || "pcs",
      department: form.department,
    };

    const { data, error } = await supabase
      .from("warehouse_items")
      .insert([newItem])
      .select()
      .single();

    if (error) {
      setSaving(false);
      setMessage("Gagal membuat barang: " + error.message);
      return;
    }

    try {
      await processTransaction({
        itemId: data.id,
        type: "Masuk",
        quantity: form.quantity,
        personName: "Administrator",
        notes: "Stok awal / penambahan barang baru",
      });

      setForm(initialForm);
      setMessage(
        "Barang berhasil ditambahkan dan transaksi masuk tercatat."
      );
    } catch (err) {
      await supabase
        .from("warehouse_items")
        .delete()
        .eq("id", data.id);

      await fetchItems();

      setMessage("Transaksi gagal: " + err.message);
    }

    setSaving(false);
  }

  // =====================================
  // BARANG MASUK DAN KELUAR
  // =====================================

  async function handleTransaction(event, type) {
    event.preventDefault();
    setMessage("");

    if (!transactionForm.item_id) {
      setMessage("Silakan pilih barang.");
      return;
    }

    if (
      !transactionForm.quantity ||
      Number(transactionForm.quantity) <= 0
    ) {
      setMessage("Jumlah transaksi harus lebih dari 0.");
      return;
    }

    setTransactionSaving(true);

    try {
      await processTransaction({
        itemId: transactionForm.item_id,
        type,
        quantity: transactionForm.quantity,
        personName: transactionForm.person_name,
        notes: transactionForm.notes,
      });

      setTransactionForm(initialTransactionForm);

      setMessage(
        type === "Masuk"
          ? "Barang masuk berhasil dicatat. Stok bertambah."
          : "Barang keluar berhasil dicatat. Stok berkurang."
      );
    } catch (err) {
      setMessage(
        err.message.includes("Stok tidak mencukupi")
          ? "Stok tidak mencukupi untuk pengeluaran tersebut."
          : "Transaksi gagal: " + err.message
      );
    }

    setTransactionSaving(false);
  }

  // =====================================
  // HAPUS BARANG
  // =====================================

  async function handleDeleteItem(id) {
    const confirmed = window.confirm(
      "Apakah kamu yakin ingin menghapus barang ini?"
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from("warehouse_items")
      .delete()
      .eq("id", id);

    if (error) {
      alert("Gagal menghapus barang: " + error.message);
      return;
    }

    await Promise.all([fetchItems(), fetchTransactions()]);

    setMessage("Barang berhasil dihapus.");
  }

  // =====================================
  // PERHITUNGAN DATA
  // =====================================

  const currentMenu = menus.find((menu) => menu.id === activePage);

  const totalStock = items.reduce(
    (total, item) => total + Number(item.quantity || 0),
    0
  );

  const today = new Date().toLocaleDateString("id-ID");

  const todayTransactions = transactions.filter(
    (transaction) =>
      new Date(transaction.created_at).toLocaleDateString("id-ID") === today
  );

  const incomingToday = todayTransactions
    .filter((transaction) => transaction.transaction_type === "Masuk")
    .reduce(
      (total, transaction) =>
        total + Number(transaction.quantity || 0),
      0
    );

  const outgoingToday = todayTransactions
    .filter((transaction) => transaction.transaction_type === "Keluar")
    .reduce(
      (total, transaction) =>
        total + Number(transaction.quantity || 0),
      0
    );

  const filteredItems =
    filterDepartment === "Semua"
      ? items
      : items.filter((item) => item.department === filterDepartment);

  const departmentCategories = categories.filter(
    (category) => category.department === form.department
  );

  const incomingTransactions = transactions.filter(
    (transaction) => transaction.transaction_type === "Masuk"
  );

  const outgoingTransactions = transactions.filter(
    (transaction) => transaction.transaction_type === "Keluar"
  );

  // =====================================
  // PENGELOMPOKAN STOK
  // =====================================

  const groupedWarehouseItems = items.reduce((groups, item) => {
    const department = item.department || "Tanpa Departemen";
    const category = item.category || "Lainnya";

    if (!groups[department]) groups[department] = {};
    if (!groups[department][category]) groups[department][category] = [];

    groups[department][category].push(item);

    return groups;
  }, {});

  // =====================================
  // STOK DEPARTEMEN
  // =====================================

  const selectedDepartmentItems = items.filter(
    (item) => item.department === selectedDepartment
  );

  const groupedDepartmentItems = selectedDepartmentItems.reduce(
    (groups, item) => {
      const category = item.category || "Lainnya";

      if (!groups[category]) groups[category] = [];

      groups[category].push(item);

      return groups;
    },
    {}
  );

  const selectedDepartmentStock = selectedDepartmentItems.reduce(
    (total, item) => total + Number(item.quantity || 0),
    0
  );

  // =====================================
  // TOTAL STOK PER DEPARTEMEN
  // =====================================

  function getDepartmentStock(departmentName) {
    return items
      .filter((item) => item.department === departmentName)
      .reduce(
        (total, item) => total + Number(item.quantity || 0),
        0
      );
  }

  function getDepartmentItemCount(departmentName) {
    return items.filter(
      (item) => item.department === departmentName
    ).length;
  }

  // =====================================
  // TAMPILAN APLIKASI
  // =====================================

  return (
    <div className="app-container">
      {/* SIDEBAR */}

      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="brand">
          <div className="brand-logo">
            <img src="/logo-qianza.png" alt="Qianza Logo" />
          </div>

          <div className="brand-name">
            <h2>QIANZA</h2>
            <span>INVENTORY SYSTEM</span>
          </div>

          <button
            className="mobile-close"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <div className="menu-label">MENU UTAMA</div>

        <nav className="navigation">
          {menus.map((menu) => {
            const Icon = menu.icon;

            return (
              <button
                key={menu.id}
                className={`nav-item ${
                  activePage === menu.id ? "active" : ""
                }`}
                onClick={() => {
                  setActivePage(menu.id);
                  setSidebarOpen(false);
                  setMessage("");
                }}
              >
                <Icon size={19} />
                <span>{menu.label}</span>

                {activePage === menu.id && (
                  <ChevronRight size={16} />
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="profile">
            <div className="profile-avatar">A</div>

            <div>
              <strong>Administrator</strong>
              <small>Admin</small>
            </div>
          </div>

          <button
            className="logout-button"
            onClick={async () => {
              const confirmed = window.confirm(
                "Apakah kamu yakin ingin keluar?"
              );

              if (!confirmed) return;

              const { error } = await supabase.auth.signOut();

              if (error) {
                alert("Gagal keluar: " + error.message);
              }
            }}
          >
            <LogOut size={17} />
            Keluar
          </button>
        </div>
      </aside>

      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* KONTEN UTAMA */}

      <main className="main-content">
        {/* HEADER */}

        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={22} />
            </button>

            <div>
              <p className="breadcrumb">QIANZA INVENTORY / MENU</p>

              <h1>
                {activePage === "department-stock"
                  ? `Stok ${selectedDepartment}`
                  : currentMenu?.label || "Dashboard"}
              </h1>
            </div>
          </div>

          <div className="topbar-right">
            <div className="header-user">
              <UserRound size={19} />
              <span>Admin</span>
            </div>
          </div>
        </header>

        {/* DASHBOARD */}

        {activePage === "dashboard" && (
          <section className="page-content">
            <div className="welcome-section">
              <div>
                <h2>Selamat Datang di QIANZA!</h2>
                <p>
                  Sistem informasi pengelolaan persediaan Pastry, Bar,
                  Kitchen dan Server.
                </p>
              </div>

              <div className="live-status">
                <span className="live-dot" />
                Sistem Aktif
              </div>
            </div>

            <div className="stats-grid">
              <StatCard
                title="Total Jenis Barang"
                value={items.length}
                description="Barang terdaftar"
                icon={<Package />}
              />

              <StatCard
                title="Total Stok"
                value={formatNumber(totalStock)}
                description="Total kuantitas semua bagian"
                icon={<ChefHat />}
              />

              <StatCard
                title="Barang Masuk"
                value={formatNumber(incomingToday)}
                description="Jumlah hari ini"
                icon={<ArrowDownToLine />}
              />

              <StatCard
                title="Barang Keluar"
                value={formatNumber(outgoingToday)}
                description="Jumlah hari ini"
                icon={<ArrowUpFromLine />}
              />
            </div>

            <div className="section-heading">
              <div>
                <h2>Monitoring Persediaan</h2>
                <p>Klik bagian untuk melihat daftar stok barang.</p>
              </div>
            </div>

            <div className="department-grid">
              {departments.map((department) => {
                const Icon = department.icon;

                const departmentItems = items.filter(
                  (item) => item.department === department.name
                );

                const departmentStock = departmentItems.reduce(
                  (total, item) =>
                    total + Number(item.quantity || 0),
                  0
                );

                return (
                  <button
                    type="button"
                    className="department-card"
                    key={department.name}
                    onClick={() => openDepartment(department.name)}
                    style={{
                      width: "100%",
                      textAlign: "left",
                      cursor: "pointer",
                      font: "inherit",
                      color: "inherit",
                      border: "none",
                    }}
                  >
                    <div className="department-icon">
                      <Icon size={21} />
                    </div>

                    <div>
                      <h3>{department.name}</h3>
                      <p>{department.description}</p>

                      <span>
                        {departmentItems.length} jenis barang
                        {" · "}
                        {formatNumber(departmentStock)} stok
                      </span>

                      <small
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "5px",
                          marginTop: "10px",
                          color: "#2563eb",
                          fontWeight: 600,
                        }}
                      >
                        Lihat stok
                        <ChevronRight size={14} />
                      </small>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="bottom-grid">
              <div className="content-card">
                <div className="card-heading">
                  <div>
                    <h3>Aktivitas Terbaru</h3>
                    <p>Riwayat transaksi persediaan.</p>
                  </div>
                </div>

                {transactions.length === 0 ? (
                  <EmptyState
                    icon={<ClipboardList size={36} />}
                    title="Belum ada aktivitas transaksi"
                    description="Transaksi barang masuk dan keluar akan muncul di sini."
                  />
                ) : (
                  <TransactionTable data={transactions.slice(0, 5)} />
                )}
              </div>

              <div className="content-card">
                <div className="card-heading">
                  <div>
                    <h3>Status Sistem</h3>
                    <p>Informasi aplikasi.</p>
                  </div>
                </div>

                <div className="system-info">
                  <div>
                    <span>Database</span>
                    <strong>{databaseStatus}</strong>
                  </div>

                  <div>
                    <span>Sinkronisasi</span>
                    <strong>Sinkronisasi data</strong>
                  </div>

                  <div>
                    <span>Mode aplikasi</span>
                    <strong>Pengembangan</strong>
                  </div>

                  <div>
                    <span>Status</span>
                    <strong className="status-text">
                      <Activity size={13} />
                      Berjalan
                    </strong>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* STOK DEPARTEMEN */}

        {activePage === "department-stock" && (
          <section className="page-content">
            <div className="welcome-section">
              <div>
                <h2>Persediaan {selectedDepartment}</h2>
                <p>
                  Daftar stok barang pada bagian {selectedDepartment}.
                </p>
              </div>

              <button className="refresh-button" onClick={fetchItems}>
                <RefreshCw size={16} />
                Perbarui
              </button>
            </div>

            <div className="stats-grid">
              <StatCard
                title="Total Jenis Barang"
                value={selectedDepartmentItems.length}
                description={`Barang di ${selectedDepartment}`}
                icon={<Package />}
              />

              <StatCard
                title="Total Persediaan"
                value={formatNumber(selectedDepartmentStock)}
                description="Jumlah seluruh stok"
                icon={<Warehouse />}
              />
            </div>

            <div className="content-card stock-list-card">
              <div className="card-heading">
                <div>
                  <h3>Daftar Stok {selectedDepartment}</h3>
                  <p>Barang dikelompokkan berdasarkan kategori.</p>
                </div>

                <button
                  className="refresh-button"
                  onClick={backToDashboard}
                >
                  <ArrowLeft size={16} />
                  Kembali
                </button>
              </div>

              {loading ? (
                <EmptyState
                  icon={<RefreshCw size={30} />}
                  title="Memuat data stok..."
                />
              ) : selectedDepartmentItems.length === 0 ? (
                <EmptyState
                  icon={<Package size={36} />}
                  title={`Belum ada barang di ${selectedDepartment}`}
                  description="Silakan tambahkan barang melalui menu Data Barang."
                />
              ) : (
                Object.entries(groupedDepartmentItems).map(
                  ([category, categoryItems]) => (
                    <div key={category} style={{ marginBottom: "25px" }}>
                      <div className="card-heading">
                        <div>
                          <h3>{category}</h3>
                          <p>{categoryItems.length} jenis barang.</p>
                        </div>
                      </div>

                      <div className="stock-table-wrapper">
                        <table className="stock-table">
                          <thead>
                            <tr>
                              <th>No.</th>
                              <th>Nama Barang</th>
                              <th>Jumlah Stok</th>
                              <th>Satuan</th>
                              <th>Terakhir Diperbarui</th>
                            </tr>
                          </thead>

                          <tbody>
                            {categoryItems.map((item, index) => (
                              <tr key={item.id}>
                                <td>{index + 1}</td>
                                <td>
                                  <strong>{item.item_name}</strong>
                                </td>
                                <td>
                                  <strong>{formatNumber(item.quantity)}</strong>
                                </td>
                                <td>{item.unit}</td>
                                <td>{formatDateTime(item.updated_at)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )
                )
              )}
            </div>
          </section>
        )}

        {/* STOK GUDANG / SEMUA DEPARTEMEN */}

        {activePage === "warehouse" && (
          <section className="page-content">
            <div className="welcome-section">
              <div>
                <h2>Stok Gudang</h2>
                <p>
                  Seluruh persediaan barang berdasarkan departemen
                  dan kategori.
                </p>
              </div>

              <button className="refresh-button" onClick={fetchItems}>
                <RefreshCw size={16} />
                Perbarui
              </button>
            </div>

            <div className="stats-grid">
              <StatCard
                title="Total Jenis Barang"
                value={items.length}
                description="Semua departemen"
                icon={<Package />}
              />

              <StatCard
                title="Total Seluruh Stok"
                value={formatNumber(totalStock)}
                description="Akumulasi semua persediaan"
                icon={<Warehouse />}
              />

              <StatCard
                title="Total Departemen"
                value={departments.length}
                description="Pastry, Bar, Kitchen, Server"
                icon={<Activity />}
              />
            </div>

            <div className="section-heading">
              <div>
                <h2>Persediaan Per Departemen</h2>
                <p>Ringkasan jumlah barang pada setiap bagian.</p>
              </div>
            </div>

            <div className="department-grid">
              {departments.map((department) => {
                const Icon = department.icon;

                return (
                  <div className="department-card" key={department.name}>
                    <div className="department-icon">
                      <Icon size={21} />
                    </div>

                    <div>
                      <h3>{department.name}</h3>
                      <p>{department.description}</p>
                      <span>
                        {getDepartmentItemCount(department.name)} jenis barang
                        {" · "}
                        {formatNumber(getDepartmentStock(department.name))} stok
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="section-heading">
              <div>
                <h2>Daftar Stok Barang</h2>
                <p>
                  Barang ditampilkan berdasarkan departemen kemudian kategori.
                </p>
              </div>
            </div>

            {loading ? (
              <div className="content-card">
                <EmptyState
                  icon={<RefreshCw size={30} />}
                  title="Memuat data stok..."
                  description="Sedang mengambil seluruh data persediaan."
                />
              </div>
            ) : items.length === 0 ? (
              <div className="content-card">
                <EmptyState
                  icon={<Warehouse size={36} />}
                  title="Belum ada data persediaan"
                  description="Tambahkan barang melalui menu Data Barang."
                />
              </div>
            ) : (
              <div className="warehouse-department-list">
                {departments.map((department) => {
                  const departmentName = department.name;
                  const categoryGroups =
                    groupedWarehouseItems[departmentName] || {};

                  const departmentItemCount =
                    getDepartmentItemCount(departmentName);

                  const departmentStock =
                    getDepartmentStock(departmentName);

                  const Icon = department.icon;

                  return (
                    <div
                      className="content-card stock-list-card"
                      key={departmentName}
                      style={{ marginBottom: "25px" }}
                    >
                      <div className="card-heading">
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "12px",
                          }}
                        >
                          <div className="department-icon">
                            <Icon size={21} />
                          </div>

                          <div>
                            <h3>{departmentName}</h3>
                            <p>
                              {department.description}
                              {" · "}
                              {departmentItemCount} jenis barang
                              {" · "}
                              {formatNumber(departmentStock)} total stok
                            </p>
                          </div>
                        </div>
                      </div>

                      {departmentItemCount === 0 ? (
                        <EmptyState
                          icon={<Package size={30} />}
                          title={`Belum ada barang di ${departmentName}`}
                          description="Barang yang ditambahkan ke departemen ini akan muncul di sini."
                        />
                      ) : (
                        Object.entries(categoryGroups).map(
                          ([category, categoryItems]) => {
                            const categoryStock = categoryItems.reduce(
                              (total, item) =>
                                total + Number(item.quantity || 0),
                              0
                            );

                            return (
                              <div
                                key={category}
                                style={{ marginBottom: "25px" }}
                              >
                                <div
                                  className="card-heading"
                                  style={{
                                    marginTop: "15px",
                                    padding: "12px 15px",
                                    background: "#f8fafc",
                                    borderRadius: "10px",
                                  }}
                                >
                                  <div>
                                    <h3>{category}</h3>
                                    <p>
                                      {categoryItems.length} jenis barang
                                      {" · "}
                                      {formatNumber(categoryStock)} total stok
                                    </p>
                                  </div>
                                </div>

                                <div className="stock-table-wrapper">
                                  <table className="stock-table">
                                    <thead>
                                      <tr>
                                        <th>No.</th>
                                        <th>Nama Barang</th>
                                        <th>Departemen</th>
                                        <th>Kategori</th>
                                        <th>Jumlah Stok</th>
                                        <th>Satuan</th>
                                        <th>Terakhir Diperbarui</th>
                                      </tr>
                                    </thead>

                                    <tbody>
                                      {categoryItems.map((item, index) => (
                                        <tr key={item.id}>
                                          <td>{index + 1}</td>
                                          <td>
                                            <strong>{item.item_name}</strong>
                                          </td>
                                          <td>
                                            <span className="department-badge">
                                              {item.department}
                                            </span>
                                          </td>
                                          <td>{item.category}</td>
                                          <td>
                                            <strong>
                                              {formatNumber(item.quantity)}
                                            </strong>
                                          </td>
                                          <td>{item.unit}</td>
                                          <td>
                                            {formatDateTime(item.updated_at)}
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            );
                          }
                        )
                      )}
                    </div>
                  );
                })}

                {Object.keys(groupedWarehouseItems)
                  .filter(
                    (departmentName) =>
                      !departments.some(
                        (department) =>
                          department.name === departmentName
                      )
                  )
                  .map((departmentName) => (
                    <div
                      className="content-card stock-list-card"
                      key={departmentName}
                    >
                      <div className="card-heading">
                        <div>
                          <h3>{departmentName}</h3>
                          <p>Departemen lainnya</p>
                        </div>
                      </div>

                      {Object.entries(
                        groupedWarehouseItems[departmentName]
                      ).map(([category, categoryItems]) => (
                        <div
                          key={category}
                          style={{ marginBottom: "20px" }}
                        >
                          <h3>{category}</h3>

                          <div className="stock-table-wrapper">
                            <table className="stock-table">
                              <thead>
                                <tr>
                                  <th>No.</th>
                                  <th>Nama Barang</th>
                                  <th>Jumlah Stok</th>
                                  <th>Satuan</th>
                                  <th>Terakhir Diperbarui</th>
                                </tr>
                              </thead>

                              <tbody>
                                {categoryItems.map((item, index) => (
                                  <tr key={item.id}>
                                    <td>{index + 1}</td>
                                    <td>
                                      <strong>{item.item_name}</strong>
                                    </td>
                                    <td>{formatNumber(item.quantity)}</td>
                                    <td>{item.unit}</td>
                                    <td>
                                      {formatDateTime(item.updated_at)}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      ))}
                    </div>
                  ))}
              </div>
            )}
          </section>
        )}

        {/* DATA BARANG */}

        {activePage === "items" && (
          <section className="page-content">
            <div className="welcome-section">
              <div>
                <h2>Data Barang</h2>
                <p>Tambahkan barang baru dan kelola data persediaan.</p>
              </div>

              <button
                className="refresh-button"
                onClick={() => {
                  fetchItems();
                  fetchCategories();
                }}
              >
                <RefreshCw size={16} />
                Perbarui
              </button>
            </div>

            <div className="content-card stock-form-card">
              <div className="card-heading">
                <div>
                  <h3>
                    <Plus size={19} /> Tambah Barang Baru
                  </h3>
                  <p>
                    Barang baru otomatis dicatat sebagai transaksi masuk.
                  </p>
                </div>
              </div>

              <form onSubmit={handleAddStock}>
                <div className="stock-form-grid">
                  <div className="form-group">
                    <label>Nama Barang *</label>
                    <input
                      type="text"
                      name="item_name"
                      placeholder="Contoh: Tepung Terigu"
                      value={form.item_name}
                      onChange={handleFormChange}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Kategori *</label>

                    <select
                      name="category"
                      value={form.category}
                      onChange={handleFormChange}
                      required
                    >
                      <option value="">Pilih kategori</option>

                      {departmentCategories.map((category) => (
                        <option
                          key={category.id}
                          value={category.category_name}
                        >
                          {category.category_name}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      className="refresh-button"
                      style={{ marginTop: "10px" }}
                      onClick={() => {
                        setShowCategoryInput(!showCategoryInput);
                        setNewCategory("");
                        setMessage("");
                      }}
                    >
                      <Plus size={15} />
                      Tambah Kategori
                    </button>

                    {showCategoryInput && (
                      <div style={{ marginTop: "10px" }}>
                        <input
                          type="text"
                          placeholder="Nama kategori baru"
                          value={newCategory}
                          onChange={(event) =>
                            setNewCategory(event.target.value)
                          }
                        />

                        <button
                          type="button"
                          className="save-stock-button"
                          style={{ marginTop: "8px" }}
                          onClick={handleAddCategory}
                          disabled={categoryLoading}
                        >
                          <Plus size={16} />
                          {categoryLoading
                            ? "Menyimpan..."
                            : "Simpan Kategori"}
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="form-group">
                    <label>Jumlah Stok Awal *</label>
                    <input
                      type="number"
                      name="quantity"
                      placeholder="Masukkan jumlah"
                      min="0.01"
                      step="0.01"
                      value={form.quantity}
                      onChange={handleFormChange}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Satuan *</label>
                    <select
                      name="unit"
                      value={form.unit}
                      onChange={handleFormChange}
                    >
                      <option value="pcs">Pcs</option>
                      <option value="kg">Kg</option>
                      <option value="gram">Gram</option>
                      <option value="liter">Liter</option>
                      <option value="ml">Ml</option>
                      <option value="botol">Botol</option>
                      <option value="pack">Pack</option>
                      <option value="dus">Dus</option>
                      <option value="sak">Sak</option>
                    </select>
                  </div>

                  <div className="form-group full-width">
                    <label>Departemen *</label>
                    <select
                      name="department"
                      value={form.department}
                      onChange={handleFormChange}
                      required
                    >
                      <option value="Pastry">Pastry</option>
                      <option value="Bar">Bar</option>
                      <option value="Kitchen">Kitchen</option>
                      <option value="Server">Server</option>
                    </select>
                  </div>
                </div>

                {message && (
                  <div className="stock-message">{message}</div>
                )}

                <button
                  type="submit"
                  className="save-stock-button"
                  disabled={saving}
                >
                  <Plus size={18} />
                  {saving ? "Menyimpan..." : "Simpan Barang"}
                </button>
              </form>
            </div>

            <div className="content-card stock-list-card">
              <div className="card-heading stock-list-heading">
                <div>
                  <h3>Daftar Semua Barang</h3>
                  <p>{filteredItems.length} jenis barang ditemukan.</p>
                </div>

                <select
                  className="department-filter"
                  value={filterDepartment}
                  onChange={(event) =>
                    setFilterDepartment(event.target.value)
                  }
                >
                  <option value="Semua">Semua Departemen</option>
                  <option value="Pastry">Pastry</option>
                  <option value="Bar">Bar</option>
                  <option value="Kitchen">Kitchen</option>
                  <option value="Server">Server</option>
                </select>
              </div>

              {loading ? (
                <EmptyState
                  icon={<RefreshCw size={30} />}
                  title="Memuat data barang..."
                />
              ) : filteredItems.length === 0 ? (
                <EmptyState
                  icon={<Package size={36} />}
                  title="Belum ada data barang"
                  description="Tambahkan barang melalui formulir di atas."
                />
              ) : (
                <div className="stock-table-wrapper">
                  <table className="stock-table">
                    <thead>
                      <tr>
                        <th>No.</th>
                        <th>Nama Barang</th>
                        <th>Kategori</th>
                        <th>Departemen</th>
                        <th>Jumlah</th>
                        <th>Satuan</th>
                        <th>Aksi</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredItems.map((item, index) => (
                        <tr key={item.id}>
                          <td>{index + 1}</td>
                          <td>
                            <strong>{item.item_name}</strong>
                          </td>
                          <td>{item.category}</td>
                          <td>
                            <span className="department-badge">
                              {item.department}
                            </span>
                          </td>
                          <td>{formatNumber(item.quantity)}</td>
                          <td>{item.unit}</td>
                          <td>
                            <button
                              className="delete-stock-button"
                              title="Hapus barang"
                              onClick={() => handleDeleteItem(item.id)}
                            >
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        )}

        {/* BARANG MASUK */}

        {activePage === "incoming" && (
          <section className="page-content">
            <TransactionPage
              title="Barang Masuk"
              description="Catat penambahan barang ke persediaan."
              type="Masuk"
              items={items}
              transactions={incomingTransactions}
              form={transactionForm}
              setForm={setTransactionForm}
              saving={transactionSaving}
              message={message}
              onSubmit={handleTransaction}
            />
          </section>
        )}

        {/* BARANG KELUAR */}

        {activePage === "outgoing" && (
          <section className="page-content">
            <TransactionPage
              title="Barang Keluar"
              description="Catat pengeluaran barang dari persediaan."
              type="Keluar"
              items={items}
              transactions={outgoingTransactions}
              form={transactionForm}
              setForm={setTransactionForm}
              saving={transactionSaving}
              message={message}
              onSubmit={handleTransaction}
            />
          </section>
        )}

        {/* RIWAYAT PENGAMBILAN */}

        {activePage === "history" && (
          <section className="page-content">
            <div className="welcome-section">
              <div>
                <h2>Riwayat Pengambilan Barang</h2>
                <p>Daftar seluruh transaksi barang keluar.</p>
              </div>

              <button
                className="refresh-button"
                onClick={fetchTransactions}
              >
                <RefreshCw size={16} />
                Perbarui
              </button>
            </div>

            <div className="content-card stock-list-card">
              <div className="card-heading">
                <div>
                  <h3>Riwayat Barang Keluar</h3>
                  <p>
                    {outgoingTransactions.length} transaksi tercatat.
                  </p>
                </div>
              </div>

              {outgoingTransactions.length === 0 ? (
                <EmptyState
                  icon={<ClipboardList size={36} />}
                  title="Belum ada riwayat pengambilan"
                  description="Transaksi barang keluar akan muncul di sini."
                />
              ) : (
                <TransactionTable data={outgoingTransactions} />
              )}
            </div>
          </section>
        )}

        {/* LAPORAN BULANAN */}

        {activePage === "reports" && (
          <section className="page-content">
            <MonthlyReports
              transactions={transactions}
              loading={loading}
              onRefresh={async () => {
                setLoading(true);
                await fetchTransactions();
                setLoading(false);
              }}
            />
          </section>
        )}

        {/* FOOTER */}

        <footer className="app-footer">
          <span>QIANZA INVENTORY © 2026</span>
          <span>Inventory Management System</span>
        </footer>
      </main>
    </div>
  );
}

// =====================================
// KOMPONEN LAPORAN BULANAN
// =====================================

function MonthlyReports({ transactions, loading, onRefresh }) {
  const now = new Date();

  const [selectedMonth, setSelectedMonth] = useState(
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`
  );

  // =====================================
  // FILTER TRANSAKSI BULANAN
  // =====================================

  const monthlyTransactions = transactions
    .filter((transaction) => {
      if (!transaction.created_at || !selectedMonth) return false;

      const date = new Date(transaction.created_at);

      const transactionMonth = [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
      ].join("-");

      return transactionMonth === selectedMonth;
    })
    .sort(
      (a, b) =>
        new Date(b.created_at) - new Date(a.created_at)
    );

  const incomingTransactions = monthlyTransactions.filter(
    (transaction) => transaction.transaction_type === "Masuk"
  );

  const outgoingTransactions = monthlyTransactions.filter(
    (transaction) => transaction.transaction_type === "Keluar"
  );

  const totalIncoming = incomingTransactions.reduce(
    (total, transaction) =>
      total + Number(transaction.quantity || 0),
    0
  );

  const totalOutgoing = outgoingTransactions.reduce(
    (total, transaction) =>
      total + Number(transaction.quantity || 0),
    0
  );

  const activeDays = new Set(
    monthlyTransactions.map((transaction) => {
      const date = new Date(transaction.created_at);

      return [
        date.getFullYear(),
        date.getMonth() + 1,
        date.getDate(),
      ].join("-");
    })
  ).size;

  const monthLabel = selectedMonth
    ? new Date(`${selectedMonth}-01T00:00:00`).toLocaleDateString(
        "id-ID",
        {
          month: "long",
          year: "numeric",
        }
      )
    : "";

  // =====================================
  // REKAP PER HARI
  // =====================================

  const dailyReports = Object.values(
    monthlyTransactions.reduce((groups, transaction) => {
      const date = new Date(transaction.created_at);

      const dateKey = [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0"),
      ].join("-");

      if (!groups[dateKey]) {
        groups[dateKey] = {
          date: dateKey,
          transactions: [],
          incoming: 0,
          outgoing: 0,
          incomingCount: 0,
          outgoingCount: 0,
        };
      }

      groups[dateKey].transactions.push(transaction);

      if (transaction.transaction_type === "Masuk") {
        groups[dateKey].incoming += Number(
          transaction.quantity || 0
        );
        groups[dateKey].incomingCount += 1;
      }

      if (transaction.transaction_type === "Keluar") {
        groups[dateKey].outgoing += Number(
          transaction.quantity || 0
        );
        groups[dateKey].outgoingCount += 1;
      }

      return groups;
    }, {})
  ).sort((a, b) => b.date.localeCompare(a.date));

  // =====================================
  // REKAP PER DEPARTEMEN
  // =====================================

  const departmentReports = Object.values(
    monthlyTransactions.reduce((groups, transaction) => {
      const department = transaction.department || "Lainnya";

      if (!groups[department]) {
        groups[department] = {
          department,
          incoming: 0,
          outgoing: 0,
          transactionCount: 0,
        };
      }

      if (transaction.transaction_type === "Masuk") {
        groups[department].incoming += Number(
          transaction.quantity || 0
        );
      }

      if (transaction.transaction_type === "Keluar") {
        groups[department].outgoing += Number(
          transaction.quantity || 0
        );
      }

      groups[department].transactionCount += 1;

      return groups;
    }, {})
  ).sort((a, b) => a.department.localeCompare(b.department));

  // =====================================
  // CETAK / SIMPAN PDF
  // =====================================

  function printMonthlyReport() {
    if (loading) {
      alert("Data laporan masih dimuat. Silakan tunggu.");
      return;
    }

    if (monthlyTransactions.length === 0) {
      alert("Tidak ada transaksi pada bulan yang dipilih.");
      return;
    }

    window.print();
  }

  // =====================================
  // TAMPILAN LAPORAN
  // =====================================

  return (
    <>
      {/* DOKUMEN KHUSUS PDF */}

      <div className="print-report">
        <div className="print-header">
          <div className="print-logo">
            <img src={QIANZA_LOGO} alt="Logo Qianza" />
          </div>

          <div className="print-header-text">
            <h1>QIANZA INVENTORY</h1>
            <h2>LAPORAN REKAPITULASI PERSEDIAAN</h2>
            <p>Periode: {monthLabel}</p>
          </div>
        </div>

        <div className="print-divider" />

        <h3 className="print-section-title">
          1. RINGKASAN BULANAN
        </h3>

        <table className="print-table summary-print-table">
          <thead>
            <tr>
              <th>Keterangan</th>
              <th>Jumlah</th>
            </tr>
          </thead>

          <tbody>
            <tr>
              <td>Total Barang Masuk</td>
              <td>{formatNumber(totalIncoming)}</td>
            </tr>
            <tr>
              <td>Total Barang Keluar</td>
              <td>{formatNumber(totalOutgoing)}</td>
            </tr>
            <tr>
              <td>Jumlah Transaksi Masuk</td>
              <td>{incomingTransactions.length}</td>
            </tr>
            <tr>
              <td>Jumlah Transaksi Keluar</td>
              <td>{outgoingTransactions.length}</td>
            </tr>
            <tr>
              <td>Total Seluruh Transaksi</td>
              <td>{monthlyTransactions.length}</td>
            </tr>
            <tr>
              <td>Hari Aktif</td>
              <td>{activeDays}</td>
            </tr>
          </tbody>
        </table>

        <h3 className="print-section-title">
          2. REKAP PER DEPARTEMEN
        </h3>

        <table className="print-table">
          <thead>
            <tr>
              <th>No.</th>
              <th>Departemen</th>
              <th>Barang Masuk</th>
              <th>Barang Keluar</th>
              <th>Jumlah Transaksi</th>
            </tr>
          </thead>

          <tbody>
            {departmentReports.length === 0 ? (
              <tr>
                <td colSpan="5">Tidak ada data transaksi.</td>
              </tr>
            ) : (
              departmentReports.map((report, index) => (
                <tr key={report.department}>
                  <td>{index + 1}</td>
                  <td>{report.department}</td>
                  <td>{formatNumber(report.incoming)}</td>
                  <td>{formatNumber(report.outgoing)}</td>
                  <td>{report.transactionCount}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <h3 className="print-section-title">
          3. REKAP AKTIVITAS HARIAN
        </h3>

        <table className="print-table">
          <thead>
            <tr>
              <th>No.</th>
              <th>Tanggal</th>
              <th>Barang Masuk</th>
              <th>Transaksi Masuk</th>
              <th>Barang Keluar</th>
              <th>Transaksi Keluar</th>
              <th>Total Transaksi</th>
            </tr>
          </thead>

          <tbody>
            {dailyReports.length === 0 ? (
              <tr>
                <td colSpan="7">Tidak ada aktivitas harian.</td>
              </tr>
            ) : (
              dailyReports.map((report, index) => (
                <tr key={report.date}>
                  <td>{index + 1}</td>
                  <td>
                    {new Date(
                      `${report.date}T00:00:00`
                    ).toLocaleDateString("id-ID", {
                      day: "2-digit",
                      month: "long",
                      year: "numeric",
                    })}
                  </td>
                  <td>{formatNumber(report.incoming)}</td>
                  <td>{report.incomingCount}</td>
                  <td>{formatNumber(report.outgoing)}</td>
                  <td>{report.outgoingCount}</td>
                  <td>{report.transactions.length}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <h3 className="print-section-title">
          4. RINCIAN TRANSAKSI
        </h3>

        <table className="print-table detail-print-table">
          <thead>
            <tr>
              <th>No.</th>
              <th>Tanggal</th>
              <th>Jam</th>
              <th>Nama Barang</th>
              <th>Departemen</th>
              <th>Jenis</th>
              <th>Jumlah</th>
              <th>Satuan</th>
              <th>Petugas</th>
              <th>Keterangan</th>
            </tr>
          </thead>

          <tbody>
            {monthlyTransactions.map((transaction, index) => (
              <tr key={transaction.id}>
                <td>{index + 1}</td>
                <td>{formatDate(transaction.created_at)}</td>
                <td>{formatTime(transaction.created_at)}</td>
                <td>{transaction.item_name}</td>
                <td>{transaction.department || "-"}</td>
                <td>{transaction.transaction_type}</td>
                <td>{formatNumber(transaction.quantity)}</td>
                <td>{transaction.unit}</td>
                <td>
                  {transaction.person_name || "Administrator"}
                </td>
                <td>{transaction.notes || "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="print-date">
          <p>Dicetak pada: {formatDateTime(new Date())}</p>
        </div>

        <div className="print-footer">
          Dokumen ini dibuat melalui sistem QIANZA INVENTORY.
        </div>
      </div>

      {/* TAMPILAN LAPORAN DI APLIKASI */}

      <div className="welcome-section no-print">
        <div>
          <h2>Laporan Bulanan</h2>
          <p>
            Rekapitulasi seluruh aktivitas barang masuk dan barang keluar
            setiap bulan.
          </p>
        </div>

        <button
          className="refresh-button"
          onClick={onRefresh}
          disabled={loading}
        >
          <RefreshCw size={16} />
          {loading ? "Memuat..." : "Perbarui Laporan"}
        </button>
      </div>

      {/* PILIH PERIODE */}

      <div className="content-card stock-form-card no-print">
        <div className="card-heading">
          <div>
            <h3>
              <CalendarDays size={19} />
              Pilih Periode Laporan
            </h3>
            <p>Pilih bulan untuk melihat dan mencetak rekap transaksi.</p>
          </div>
        </div>

        <div className="stock-form-grid">
          <div className="form-group">
            <label>Bulan dan Tahun</label>

            <input
              type="month"
              value={selectedMonth}
              onChange={(event) =>
                setSelectedMonth(event.target.value)
              }
            />
          </div>

          <div className="form-group full-width">
            <label>Periode yang dipilih</label>

            <div className="report-selected-period">
              {monthLabel}
            </div>
          </div>
        </div>

        <div className="report-actions">
          <button
            className="save-stock-button"
            type="button"
            onClick={printMonthlyReport}
            disabled={loading || monthlyTransactions.length === 0}
          >
            <Printer size={18} />
            Cetak / Simpan PDF
          </button>
        </div>

        <p className="report-help">
          Laporan akan dibuka pada jendela cetak. Pilih "Save as PDF"
          untuk menyimpan laporan sebagai dokumen PDF.
        </p>
      </div>

      {/* STATISTIK BULANAN */}

      <div className="stats-grid no-print">
        <StatCard
          title="Total Barang Masuk"
          value={formatNumber(totalIncoming)}
          description={`${incomingTransactions.length} transaksi masuk`}
          icon={<ArrowDownToLine />}
        />

        <StatCard
          title="Total Barang Keluar"
          value={formatNumber(totalOutgoing)}
          description={`${outgoingTransactions.length} transaksi keluar`}
          icon={<ArrowUpFromLine />}
        />

        <StatCard
          title="Total Transaksi"
          value={monthlyTransactions.length}
          description="Transaksi pada bulan terpilih"
          icon={<ClipboardList />}
        />

        <StatCard
          title="Hari Aktif"
          value={activeDays}
          description="Hari dengan aktivitas transaksi"
          icon={<CalendarDays />}
        />
      </div>

      {/* REKAP DEPARTEMEN */}

      <div className="section-heading no-print">
        <div>
          <h2>Rekap Per Departemen</h2>
          <p>
            Ringkasan aktivitas persediaan setiap bagian selama {monthLabel}.
          </p>
        </div>
      </div>

      <div className="content-card stock-list-card no-print">
        {loading ? (
          <EmptyState
            icon={<RefreshCw size={30} />}
            title="Memuat laporan..."
          />
        ) : departmentReports.length === 0 ? (
          <EmptyState
            icon={<Warehouse size={35} />}
            title="Belum ada data departemen"
            description="Data akan muncul setelah transaksi tercatat."
          />
        ) : (
          <div className="stock-table-wrapper">
            <table className="stock-table">
              <thead>
                <tr>
                  <th>No.</th>
                  <th>Departemen</th>
                  <th>Barang Masuk</th>
                  <th>Barang Keluar</th>
                  <th>Total Transaksi</th>
                </tr>
              </thead>

              <tbody>
                {departmentReports.map((report, index) => (
                  <tr key={report.department}>
                    <td>{index + 1}</td>
                    <td>
                      <strong>{report.department}</strong>
                    </td>
                    <td style={{ color: "#15966a" }}>
                      <strong>{formatNumber(report.incoming)}</strong>
                    </td>
                    <td style={{ color: "#dc5555" }}>
                      <strong>{formatNumber(report.outgoing)}</strong>
                    </td>
                    <td>{report.transactionCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* REKAP HARIAN */}

      <div className="section-heading no-print">
        <div>
          <h2>Rekap Aktivitas Harian</h2>
          <p>Ringkasan transaksi setiap tanggal dalam {monthLabel}.</p>
        </div>
      </div>

      <div className="content-card stock-list-card no-print">
        {loading ? (
          <EmptyState
            icon={<RefreshCw size={30} />}
            title="Memuat laporan..."
          />
        ) : dailyReports.length === 0 ? (
          <EmptyState
            icon={<FileBarChart size={36} />}
            title="Belum ada laporan bulan ini"
            description="Belum terdapat transaksi pada periode yang dipilih."
          />
        ) : (
          <div className="stock-table-wrapper">
            <table className="stock-table">
              <thead>
                <tr>
                  <th>No.</th>
                  <th>Tanggal</th>
                  <th>Barang Masuk</th>
                  <th>Transaksi Masuk</th>
                  <th>Barang Keluar</th>
                  <th>Transaksi Keluar</th>
                  <th>Total Transaksi</th>
                </tr>
              </thead>

              <tbody>
                {dailyReports.map((report, index) => (
                  <tr key={report.date}>
                    <td>{index + 1}</td>
                    <td>
                      <strong>
                        {new Date(
                          `${report.date}T00:00:00`
                        ).toLocaleDateString("id-ID", {
                          day: "2-digit",
                          month: "long",
                          year: "numeric",
                        })}
                      </strong>
                    </td>
                    <td style={{ color: "#15966a" }}>
                      {formatNumber(report.incoming)}
                    </td>
                    <td>{report.incomingCount}</td>
                    <td style={{ color: "#dc5555" }}>
                      {formatNumber(report.outgoing)}
                    </td>
                    <td>{report.outgoingCount}</td>
                    <td>{report.transactions.length}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* RINCIAN TRANSAKSI */}

      <div className="section-heading no-print">
        <div>
          <h2>Rincian Transaksi Bulanan</h2>
          <p>Seluruh barang masuk dan keluar pada {monthLabel}.</p>
        </div>
      </div>

      <div className="content-card stock-list-card no-print">
        {loading ? (
          <EmptyState
            icon={<RefreshCw size={30} />}
            title="Memuat transaksi..."
          />
        ) : monthlyTransactions.length === 0 ? (
          <EmptyState
            icon={<ClipboardList size={36} />}
            title="Belum ada transaksi"
            description="Rincian transaksi akan muncul di sini."
          />
        ) : (
          <div className="stock-table-wrapper">
            <table className="stock-table">
              <thead>
                <tr>
                  <th>No.</th>
                  <th>Tanggal</th>
                  <th>Jam</th>
                  <th>Nama Barang</th>
                  <th>Departemen</th>
                  <th>Jenis Transaksi</th>
                  <th>Jumlah</th>
                  <th>Satuan</th>
                  <th>Petugas</th>
                  <th>Keterangan</th>
                </tr>
              </thead>

              <tbody>
                {monthlyTransactions.map((transaction, index) => (
                  <tr key={transaction.id}>
                    <td>{index + 1}</td>
                    <td>{formatDate(transaction.created_at)}</td>
                    <td>{formatTime(transaction.created_at)}</td>
                    <td>
                      <strong>{transaction.item_name}</strong>
                    </td>
                    <td>
                      <span className="department-badge">
                        {transaction.department}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`report-type-badge ${
                          transaction.transaction_type === "Masuk"
                            ? "report-in"
                            : "report-out"
                        }`}
                      >
                        {transaction.transaction_type}
                      </span>
                    </td>
                    <td>
                      <strong>
                        {formatNumber(transaction.quantity)}
                      </strong>
                    </td>
                    <td>{transaction.unit}</td>
                    <td>
                      {transaction.person_name || "Administrator"}
                    </td>
                    <td>{transaction.notes || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}

// =====================================
// KOMPONEN TRANSAKSI
// =====================================

function TransactionPage({
  title,
  description,
  type,
  items,
  transactions,
  form,
  setForm,
  saving,
  message,
  onSubmit,
}) {
  const availableItems = items.filter(
    (item) => Number(item.quantity) > 0 || type === "Masuk"
  );

  const selectedItem = items.find(
    (item) => item.id === form.item_id
  );

  return (
    <>
      <div className="welcome-section">
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>

        <div className="live-status">
          <span className="live-dot" />
          Transaksi Aktif
        </div>
      </div>

      <div className="content-card stock-form-card">
        <div className="card-heading">
          <div>
            <h3>
              {type === "Masuk" ? (
                <ArrowDownToLine size={19} />
              ) : (
                <ArrowUpFromLine size={19} />
              )}
              Formulir {title}
            </h3>

            <p>
              Isi data transaksi untuk memperbarui jumlah stok secara otomatis.
            </p>
          </div>
        </div>

        <form onSubmit={(event) => onSubmit(event, type)}>
          <div className="stock-form-grid">
            <div className="form-group full-width">
              <label>Pilih Barang *</label>

              <select
                value={form.item_id}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    item_id: event.target.value,
                  }))
                }
                required
              >
                <option value="">Pilih barang</option>

                {availableItems.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.item_name} ({item.department}) - Stok:{" "}
                    {item.quantity} {item.unit}
                  </option>
                ))}
              </select>

              {selectedItem && (
                <small>
                  Stok tersedia: {formatNumber(selectedItem.quantity)}{" "}
                  {selectedItem.unit}
                </small>
              )}
            </div>

            <div className="form-group">
              <label>Jumlah {title} *</label>

              <input
                type="number"
                min="0.01"
                step="0.01"
                placeholder="Masukkan jumlah"
                value={form.quantity}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    quantity: event.target.value,
                  }))
                }
                required
              />
            </div>

            <div className="form-group">
              <label>Nama Petugas</label>

              <input
                type="text"
                value={form.person_name}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    person_name: event.target.value,
                  }))
                }
                placeholder="Nama petugas"
              />
            </div>

            <div className="form-group full-width">
              <label>Keterangan</label>

              <input
                type="text"
                value={form.notes}
                onChange={(event) =>
                  setForm((previous) => ({
                    ...previous,
                    notes: event.target.value,
                  }))
                }
                placeholder="Contoh: Pembelian stok / kebutuhan operasional"
              />
            </div>
          </div>

          {message && (
            <div className="stock-message">{message}</div>
          )}

          <button
            type="submit"
            className="save-stock-button"
            disabled={saving}
          >
            {type === "Masuk" ? (
              <ArrowDownToLine size={18} />
            ) : (
              <ArrowUpFromLine size={18} />
            )}

            {saving ? "Memproses..." : `Simpan ${title}`}
          </button>
        </form>
      </div>

      <div className="content-card stock-list-card">
        <div className="card-heading">
          <div>
            <h3>Riwayat {title}</h3>
            <p>{transactions.length} transaksi tercatat.</p>
          </div>
        </div>

        {transactions.length === 0 ? (
          <EmptyState
            icon={<ClipboardList size={36} />}
            title={`Belum ada transaksi ${title.toLowerCase()}`}
            description="Transaksi yang berhasil disimpan akan muncul di sini."
          />
        ) : (
          <TransactionTable data={transactions} />
        )}
      </div>
    </>
  );
}

// =====================================
// TABEL TRANSAKSI
// =====================================

function TransactionTable({ data }) {
  return (
    <div className="stock-table-wrapper">
      <table className="stock-table">
        <thead>
          <tr>
            <th>No.</th>
            <th>Nama Barang</th>
            <th>Departemen</th>
            <th>Jenis Transaksi</th>
            <th>Jumlah</th>
            <th>Petugas</th>
            <th>Keterangan</th>
            <th>Tanggal dan Jam</th>
          </tr>
        </thead>

        <tbody>
          {data.map((transaction, index) => (
            <tr key={transaction.id}>
              <td>{index + 1}</td>
              <td>
                <strong>{transaction.item_name}</strong>
              </td>
              <td>{transaction.department}</td>
              <td>
                <span className="department-badge">
                  {transaction.transaction_type}
                </span>
              </td>
              <td>{formatNumber(transaction.quantity)}</td>
              <td>
                {transaction.person_name || "Administrator"}
              </td>
              <td>{transaction.notes || "-"}</td>
              <td>
                <div style={{ minWidth: "160px" }}>
                  <div>
                    <CalendarDays size={13} />
                    {" "}{formatDate(transaction.created_at)}
                  </div>

                  <small>
                    <Clock size={12} />
                    {" "}{formatTime(transaction.created_at)}
                  </small>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// =====================================
// KOMPONEN STATISTIK
// =====================================

function StatCard({ title, value, description, icon }) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{title}</span>
        <div className="stat-icon">{icon}</div>
      </div>

      <h2>{value}</h2>
      <p>{description}</p>
    </div>
  );
}

// =====================================
// KOMPONEN KOSONG
// =====================================

function EmptyState({ icon, title, description }) {
  return (
    <div className="empty-state">
      {icon}
      <strong>{title}</strong>
      {description && <span>{description}</span>}
    </div>
  );
}

export default App;
