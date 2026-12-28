import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  LayoutDashboard,
  Users,
  Mail,
  FileText,
  UserPlus,
  Send,
  Search,
  RefreshCw,
  Download,
  LogOut,
  CheckCircle2,
  Settings,
  Menu,
  User,
} from "lucide-react";
import { api } from "./api";
import AuthWindow from "./components/AuthWindow";
import DashboardPanel from "./components/DashboardPanel";
import ClientTable from "./components/ClientTable";
import ClientModal from "./components/ClientModal";
import SendEmailModal from "./components/SendEmailModal";
import SentEmailPanel from "./components/SentEmailPanel";
import TemplateModal from "./components/TemplateModal";
import TemplatesPanel from "./components/TemplatesPanel";
import SettingsPanel from "./components/SettingsPanel";

export default function App() {
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);

  const [activeTab, setActiveTab] = useState("dashboard"); // 'dashboard' | 'clients' | 'emails' | 'templates' | 'settings'
  const [clients, setClients] = useState([]);
  const [emails, setEmails] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [loadingClients, setLoadingClients] = useState(false);

  // Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [cityFilter, setCityFilter] = useState("All");
  const [sectionFilter, setSectionFilter] = useState("All");

  // Bottom Sent Email Drawer
  const [emailDrawerOpen, setEmailDrawerOpen] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // Client Info selection mode (for Send Email)
  const [selectMode, setSelectMode] = useState(false);
  const [selectedClientIds, setSelectedClientIds] = useState(new Set());
  const [emailPreselectIds, setEmailPreselectIds] = useState([]);

  // Modals
  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [emailModalOpen, setEmailModalOpen] = useState(false);
  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);

  // Settings (Daily Email Limit)
  const [settings, setSettings] = useState(() => {
    try {
      const saved = localStorage.getItem("dbvertex_settings");
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      enforceDailyLimit: true,
      dailyEmailLimit: 100,
      defaultSenderName: "",
    };
  });

  // Toast
  const [toast, setToast] = useState("");

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3200);
  }, []);

  const handleSaveSettings = (nextSettings) => {
    setSettings(nextSettings);
    localStorage.setItem("dbvertex_settings", JSON.stringify(nextSettings));
    showToast(`Saved settings (Daily limit: ${nextSettings.dailyEmailLimit})`);
  };

  // Aaj bheje gaye emails ka count
  const sentTodayCount = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return emails.filter((e) => {
      const d = e.sentAt || e.createdAt || "";
      return String(d).slice(0, 10) === today && e.status !== "failed";
    }).length;
  }, [emails]);

  // Verify existing token on load
  useEffect(() => {
    const token = localStorage.getItem("dbvertex_token");
    if (!token) {
      setAuthChecking(false);
      return;
    }
    api
      .me()
      .then((res) => setUser(res.user))
      .catch(() => {
        localStorage.removeItem("dbvertex_token");
        setUser(null);
      })
      .finally(() => setAuthChecking(false));
  }, []);

  const loadAllData = useCallback(async () => {
    if (!user) return;
    setLoadingClients(true);
    try {
      const [clientList, emailList, templateList] = await Promise.all([
        api.getClients(),
        api.getEmails(),
        api.getTemplates().catch(() => []),
      ]);
      setClients(clientList);
      setEmails(emailList);
      setTemplates(templateList);
    } catch (err) {
      showToast(err.message || "Failed to sync with MongoDB");
    } finally {
      setLoadingClients(false);
    }
  }, [user, showToast]);

  useEffect(() => {
    if (user) {
      loadAllData();
    }
  }, [user, loadAllData]);

  // Unique filter values
  const uniqueCities = useMemo(() => {
    const set = new Set(clients.map((c) => c.cityName).filter(Boolean));
    return ["All", ...Array.from(set).sort()];
  }, [clients]);

  const uniqueSections = useMemo(() => {
    const set = new Set(clients.map((c) => c.section).filter(Boolean));
    return ["All", ...Array.from(set).sort()];
  }, [clients]);

  // Filtered client list
  const filteredClients = useMemo(() => {
    return clients.filter((c) => {
      if (statusFilter !== "All" && c.interestedStatus !== statusFilter)
        return false;
      if (cityFilter !== "All" && c.cityName !== cityFilter) return false;
      if (sectionFilter !== "All" && c.section !== sectionFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = [
          c.clientName,
          c.companyName,
          c.cityName,
          c.section,
          c.contactInfo,
          c.interestedStatus,
          c.postComment,
          c.finalComment,
          c.clientInterestedOrReply,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [clients, statusFilter, cityFilter, sectionFilter, search]);

  const handleSaveClient = async (formData) => {
    if (editingClient) {
      const updated = await api.updateClient(editingClient._id, formData);
      setClients((prev) =>
        prev.map((c) => (c._id === updated._id ? updated : c)),
      );
      showToast(`Updated client "${updated.clientName}"`);
    } else {
      const created = await api.createClient(formData);
      setClients((prev) => [created, ...prev]);
      showToast(`Added client "${created.clientName}" to client_info`);
    }
    setEditingClient(null);
  };

  const handleDeleteClient = async (client) => {
    if (!window.confirm(`Delete "${client.clientName}" from client_info?`)) {
      return;
    }
    try {
      await api.deleteClient(client._id);
      setClients((prev) => prev.filter((c) => c._id !== client._id));
      showToast(`Deleted "${client.clientName}"`);
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleSendEmail = async (payload, importRows = null) => {
    if (settings.enforceDailyLimit) {
      const remaining = Math.max(0, settings.dailyEmailLimit - sentTodayCount);
      if (payload.length > remaining) {
        showToast(
          `Daily limit reached! Remaining today: ${remaining}, selected: ${payload.length}`,
        );
        return;
      }
    }

    let emailsToSend = payload;
    let importedCount = 0;

    // 1) Optionally register Excel recipients as clients first
    if (importRows && importRows.length) {
      const importRes = await api.bulkCreateClients(importRows);
      const inserted = importRes.inserted || [];
      importedCount = inserted.length;
      if (inserted.length) {
        setClients((prev) => [...inserted, ...prev]);
        const idByEmail = new Map(
          inserted.map((c) => [String(c.contactInfo).toLowerCase(), c._id]),
        );
        emailsToSend = payload.map((p) => ({
          ...p,
          clientId:
            p.clientId || idByEmail.get(p.toEmail.toLowerCase()) || null,
        }));
      }
    }

    // 2) Send all emails
    const res = await api.sendBulkEmails(emailsToSend);
    setEmails((prev) => [...(res.emails || []), ...prev]);
    setEmailDrawerOpen(true);

    const { sent = 0, failed = 0, skipped = 0 } = res.summary || {};
    const parts = [
      res.smtpConfigured
        ? `${sent} email(s) sent`
        : `${sent} email(s) saved to Sent Emails`,
    ];
    if (failed) parts.push(`${failed} failed`);
    if (skipped) parts.push(`${skipped} skipped`);
    if (importedCount) parts.push(`${importedCount} new client(s) registered`);
    showToast(parts.join(" • "));
  };

  const handleDeleteEmail = async (id) => {
    try {
      await api.deleteEmail(id);
      setEmails((prev) => prev.filter((e) => e._id !== id));
      showToast("Email record removed");
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleSaveTemplate = async (payload) => {
    if (editingTemplate) {
      const updated = await api.updateTemplate(editingTemplate._id, payload);
      setTemplates((prev) =>
        prev.map((t) => (t._id === updated._id ? updated : t)),
      );
      showToast(`Updated template "${updated.name}"`);
    } else {
      const created = await api.createTemplate(payload);
      setTemplates((prev) => [created, ...prev]);
      showToast(`Created template "${created.name}"`);
    }
    setEditingTemplate(null);
  };

  const handleDeleteTemplate = async (tpl) => {
    if (!window.confirm(`Delete template "${tpl.name}"?`)) return;
    try {
      await api.deleteTemplate(tpl._id);
      setTemplates((prev) => prev.filter((t) => t._id !== tpl._id));
      showToast(`Deleted template "${tpl.name}"`);
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleToggleTemplateStatus = async (tpl, isActive) => {
    try {
      const updated = await api.setTemplateStatus(tpl._id, isActive);
      setTemplates((prev) =>
        prev.map((t) => (t._id === updated._id ? updated : t)),
      );
      showToast(
        `Template "${updated.name}" is now ${isActive ? "Active" : "Inactive"}`,
      );
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleExportCSV = () => {
    const headers = [
      "City Name",
      "Section",
      "Client Name",
      "LinkedIn Profile URL",
      "Company Name",
      "No./Email",
      "Website Link",
      "Social Site Link",
      "Sent Invitation",
      "Post Link",
      "Comment",
      "Likes",
      "Client Interested or Reply",
      "Outreach Date",
      "Next Follow Up",
      "Interested Status",
      "Past",
      "Final Comment",
    ];
    const rows = filteredClients.map((c) => [
      c.cityName,
      c.section,
      c.clientName,
      c.linkedinProfileUrl,
      c.companyName,
      c.contactInfo,
      c.websiteLink,
      c.socialSiteLink,
      c.sentInvitation,
      c.postLink,
      c.postComment,
      c.likes,
      c.clientInterestedOrReply,
      c.outreachDate,
      c.nextFollowUp,
      c.interestedStatus,
      c.past,
      c.finalComment,
    ]);
    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((val) => `"${String(val || "").replace(/"/g, '""')}"`)
          .join(","),
      )
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `dbvertex_clients_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Exported CSV file");
  };

  const handleLogout = () => {
    localStorage.removeItem("dbvertex_token");
    setUser(null);
    setClients([]);
    setEmails([]);
    setTemplates([]);
  };

  if (authChecking) {
    return (
      <div className="auth-desktop-bg" style={{ color: "#cbd5e1" }}>
        Initializing Admin Pannel...
      </div>
    );
  }

  if (!user) {
    return <AuthWindow onAuthSuccess={(u) => setUser(u)} />;
  }

  const initials = (user.name || "U")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const pageMeta = {
    dashboard: { title: "Dashboard", subtitle: "Overview of your clients & emails" },
    clients: { title: "Client Info", subtitle: `${filteredClients.length} of ${clients.length} clients` },
    emails: { title: "Sent Emails", subtitle: `${emails.length} total sent` },
    templates: { title: "Email Templates", subtitle: `${templates.length} saved templates` },
    settings: { title: "Settings", subtitle: "Daily email limit & preferences" },
  }[activeTab] || { title: "Admin Panel", subtitle: "" };

  const pageTitle = {
    dashboard: "Dashboard",
    clients: "Client Info",
    emails: "Sent Emails",
    templates: "Templates",
    settings: "Settings",
  }[activeTab] || "Dashboard";

  return (
    <div className="sb-app">
      {/* SB Admin Top Dark Navbar (#212529) */}
      <header className="sb-topnav">
        <div className="sb-topnav-left">
          <span
            className="sb-brand"
            onClick={() => setActiveTab("dashboard")}
          >
            Admin Panel
          </span>
          <button
            type="button"
            className="sb-toggle-btn"
            onClick={() => setSidebarOpen((v) => !v)}
            title="Toggle Sidebar"
          >
            <Menu size={18} />
          </button>
        </div>

        <div className="sb-topnav-right">
          {(() => {
            const limit = Math.max(1, Number(settings.dailyEmailLimit) || 100);
            const remaining = Math.max(0, limit - sentTodayCount);
            const isLow = remaining <= Math.ceil(limit * 0.1);
            const isZero = remaining === 0;
            return (
              <button
                type="button"
                className={`sb-remaining-pill ${isZero ? "zero" : isLow ? "low" : ""}`}
                onClick={() => setActiveTab("settings")}
                title={`Sent Today: ${sentTodayCount} / ${limit} — Click to change daily limit`}
              >
                <Mail size={14} />
                <span>
                  Remaining: <strong>{remaining}</strong> / {limit}
                </span>
              </button>
            );
          })()}

          <div className="sb-search-group">
            <input
              type="text"
              placeholder="Search for..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                if (activeTab !== "clients" && e.target.value.trim()) {
                  setActiveTab("clients");
                }
              }}
            />
            <button
              type="button"
              className="sb-search-btn"
              onClick={() => setActiveTab("clients")}
              title="Search"
            >
              <Search size={15} />
            </button>
          </div>

          <button
            type="button"
            className="sb-top-icon-btn"
            onClick={loadAllData}
            title="Refresh"
          >
            <RefreshCw size={15} />
          </button>

          <button
            type="button"
            className="sb-top-icon-btn"
            onClick={() => setActiveTab("settings")}
            title={`${user.name} (${user.email})`}
          >
            <User size={16} />
          </button>
        </div>
      </header>

      {/* SB Admin Body: Dark Sidebar + White Main */}
      <div className="sb-body">
        {sidebarOpen && (
          <aside className="sb-sidebar">
            <div className="sb-sidebar-menu">
              <div className="sb-menu-heading">CORE</div>
              <button
                type="button"
                className={`sb-nav-link ${activeTab === "dashboard" ? "active" : ""}`}
                onClick={() => setActiveTab("dashboard")}
              >
                <span className="sb-nav-left">
                  <LayoutDashboard size={15} />
                  <span>Dashboard</span>
                </span>
              </button>

              <div className="sb-menu-heading">WORKSPACE</div>
              <button
                type="button"
                className={`sb-nav-link ${activeTab === "clients" ? "active" : ""}`}
                onClick={() => setActiveTab("clients")}
              >
                <span className="sb-nav-left">
                  <Users size={15} />
                  <span>Client Info</span>
                </span>
              </button>

              <button
                type="button"
                className={`sb-nav-link ${activeTab === "emails" ? "active" : ""}`}
                onClick={() => setActiveTab("emails")}
              >
                <span className="sb-nav-left">
                  <Mail size={15} />
                  <span>Sent Emails</span>
                </span>
              </button>

              <button
                type="button"
                className={`sb-nav-link ${activeTab === "templates" ? "active" : ""}`}
                onClick={() => setActiveTab("templates")}
              >
                <span className="sb-nav-left">
                  <FileText size={15} />
                  <span>Templates</span>
                </span>
              </button>

              <button
                type="button"
                className={`sb-nav-link ${activeTab === "settings" ? "active" : ""}`}
                onClick={() => setActiveTab("settings")}
              >
                <span className="sb-nav-left">
                  <Settings size={15} />
                  <span>Settings</span>
                </span>
              </button>

              <div className="sb-menu-heading">QUICK ACTIONS</div>
              <button
                type="button"
                className="sb-nav-link"
                onClick={() => {
                  setEditingClient(null);
                  setClientModalOpen(true);
                }}
              >
                <span className="sb-nav-left">
                  <UserPlus size={15} />
                  <span>Add Client</span>
                </span>
              </button>

              <button
                type="button"
                className="sb-nav-link"
                onClick={() => {
                  setEmailPreselectIds([]);
                  setEmailModalOpen(true);
                }}
              >
                <span className="sb-nav-left">
                  <Send size={15} />
                  <span>Send Email</span>
                </span>
              </button>
            </div>

            <div className="sb-sidebar-footer">
              <div>
                <div className="sb-logged-label">Logged in as:</div>
                <div className="sb-logged-name">{user.name}</div>
              </div>
              <button
                type="button"
                className="sb-logout-icon"
                onClick={handleLogout}
                title="Sign Out"
              >
                <LogOut size={15} />
              </button>
            </div>
          </aside>
        )}

        {/* White Main Content Area */}
        <main className="sb-main">
          {activeTab !== "dashboard" && (
            <div className="sb-page-head">
              <h1 className="sb-h1">{pageTitle}</h1>
              <div className="sb-breadcrumb">
                <span>Dashboard / {pageTitle}</span>
                {activeTab === "clients" && (
                  <div className="sb-filter-row">
                    <select
                      className="filter-select"
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                    >
                      <option value="All">Status: All</option>
                      <option value="Interested">Interested</option>
                      <option value="Follow Up">Follow Up</option>
                      <option value="Converted">Converted</option>
                      <option value="Pending">Pending</option>
                      <option value="Not Interested">Not Interested</option>
                    </select>

                    <select
                      className="filter-select"
                      value={cityFilter}
                      onChange={(e) => setCityFilter(e.target.value)}
                    >
                      {uniqueCities.map((city) => (
                        <option key={city} value={city}>
                          {city === "All" ? "City: All" : city}
                        </option>
                      ))}
                    </select>

                    <select
                      className="filter-select"
                      value={sectionFilter}
                      onChange={(e) => setSectionFilter(e.target.value)}
                    >
                      {uniqueSections.map((sec) => (
                        <option key={sec} value={sec}>
                          {sec === "All" ? "Section: All" : sec}
                        </option>
                      ))}
                    </select>

                    {!selectMode && (
                      <button
                        type="button"
                        className="btn btn-emerald"
                        onClick={() => {
                          setSelectMode(true);
                          setSelectedClientIds(new Set());
                        }}
                      >
                        <Send size={13} />
                        Send Email
                      </button>
                    )}

                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={handleExportCSV}
                    >
                      <Download size={13} />
                      Export
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Selection bar (Client Info -> Send Email) */}
          {activeTab === "clients" && selectMode && (
            <div className="sb-card selection-bar" style={{ marginBottom: 12 }}>
              <span style={{ fontWeight: 700 }}>
                {selectedClientIds.size} client(s) selected
              </span>
              <span style={{ color: "#0d6efd", fontSize: 12.5 }}>
                Tick the checkboxes in the table to choose who receives the email.
              </span>
              <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setSelectMode(false);
                    setSelectedClientIds(new Set());
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-emerald"
                  disabled={!selectedClientIds.size}
                  onClick={() => {
                    setEmailPreselectIds(Array.from(selectedClientIds));
                    setEmailModalOpen(true);
                  }}
                >
                  <Send size={13} />
                  Send Email to Selected ({selectedClientIds.size})
                </button>
              </div>
            </div>
          )}

          {/* Workspace Content */}
          <div className="sb-content">
            {activeTab === "dashboard" ? (
              <DashboardPanel
                clients={clients}
                emails={emails}
                templates={templates}
                onNavigate={setActiveTab}
              />
            ) : activeTab === "emails" ? (
              <SentEmailPanel
                emails={emails}
                isOpen={true}
                fullMode={true}
                onDelete={handleDeleteEmail}
              />
            ) : activeTab === "settings" ? (
              <SettingsPanel
                settings={settings}
                onSave={handleSaveSettings}
                sentTodayCount={sentTodayCount}
              />
            ) : activeTab === "templates" ? (
              <TemplatesPanel
                templates={templates}
                onCreate={() => {
                  setEditingTemplate(null);
                  setTemplateModalOpen(true);
                }}
                onEdit={(tpl) => {
                  setEditingTemplate(tpl);
                  setTemplateModalOpen(true);
                }}
                onDelete={handleDeleteTemplate}
                onToggleStatus={handleToggleTemplateStatus}
              />
            ) : (
              <>
                <ClientTable
                  clients={filteredClients}
                  loading={loadingClients}
                  onEdit={(c) => {
                    setEditingClient(c);
                    setClientModalOpen(true);
                  }}
                  onDelete={handleDeleteClient}
                  selectionMode={selectMode}
                  selectedIds={selectedClientIds}
                  onSelectionChange={setSelectedClientIds}
                />

                {/* Bottom Sent Emails Panel */}
                <SentEmailPanel
                  emails={emails}
                  isOpen={emailDrawerOpen}
                  onToggle={() => setEmailDrawerOpen((v) => !v)}
                  onDelete={handleDeleteEmail}
                />
              </>
            )}
          </div>
        </main>
      </div>

      {/* Modals */}
      <ClientModal
        isOpen={clientModalOpen}
        onClose={() => {
          setClientModalOpen(false);
          setEditingClient(null);
        }}
        onSave={handleSaveClient}
        initialData={editingClient}
      />

      <SendEmailModal
        isOpen={emailModalOpen}
        onClose={() => setEmailModalOpen(false)}
        onSend={async (payload, importRows) => {
          await handleSendEmail(payload, importRows);
          setSelectMode(false);
          setSelectedClientIds(new Set());
        }}
        preselectedIds={emailPreselectIds}
        clients={clients}
        templates={templates}
        user={user}
        onOpenCreateTemplate={() => {
          setEditingTemplate(null);
          setTemplateModalOpen(true);
        }}
      />

      <TemplateModal
        isOpen={templateModalOpen}
        onClose={() => {
          setTemplateModalOpen(false);
          setEditingTemplate(null);
        }}
        onSave={handleSaveTemplate}
        initialData={editingTemplate}
        user={user}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="toast">
          <CheckCircle2 size={15} color="#4ade80" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
