import React, { useState, useEffect } from "react";
import { Save, Mail, ShieldCheck, AlertTriangle } from "lucide-react";

export default function SettingsPanel({ settings, onSave, sentTodayCount }) {
    const [form, setForm] = useState(settings);

    useEffect(() => {
        setForm(settings);
    }, [settings]);

    const handleSubmit = (e) => {
        e.preventDefault();
        onSave({
            ...form,
            dailyEmailLimit: Math.max(1, Number(form.dailyEmailLimit) || 1),
        });
    };

    const remaining = Math.max(0, form.dailyEmailLimit - sentTodayCount);
    const usagePercent = Math.min(
        100,
        Math.round((sentTodayCount / Math.max(1, form.dailyEmailLimit)) * 100),
    );

    return (
        <div
            style={{
                padding: 20,
                maxWidth: 680,
                overflowY: "auto",
                height: "100%",
            }}
        >
            <form
                onSubmit={handleSubmit}
                style={{
                    background: "#ffffff",
                    border: "1px solid #e2e8f0",
                    borderRadius: 10,
                    padding: 20,
                    display: "flex",
                    flexDirection: "column",
                    gap: 18,
                }}
            >
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <Mail size={18} color="#2563eb" />
                    <div>
                        <h3
                            style={{ margin: 0, fontSize: 15, fontWeight: 700 }}
                        >
                            Daily Email Sending Settings
                        </h3>
                        <p
                            style={{
                                margin: "2px 0 0",
                                fontSize: 12,
                                color: "#64748b",
                            }}
                        >
                            Control how many emails can be sent per day from
                            Admin Pannel.
                        </p>
                    </div>
                </div>

                {/* Today's Usage Summary */}
                <div
                    style={{
                        background: "#f8fafc",
                        border: "1px solid #e2e8f0",
                        borderRadius: 8,
                        padding: 14,
                    }}
                >
                    <div
                        style={{
                            display: "flex",
                            justifyContent: "space-between",
                            fontSize: 12,
                            fontWeight: 600,
                            marginBottom: 8,
                        }}
                    >
                        <span>Sent Today: {sentTodayCount}</span>
                        <span>
                            Remaining: {remaining} / {form.dailyEmailLimit}
                        </span>
                    </div>
                    <div
                        style={{
                            height: 8,
                            background: "#e2e8f0",
                            borderRadius: 999,
                            overflow: "hidden",
                        }}
                    >
                        <div
                            style={{
                                width: `${usagePercent}%`,
                                height: "100%",
                                background:
                                    usagePercent >= 90 ? "#ef4444" : "#10b981",
                                transition: "width 0.25s ease",
                            }}
                        />
                    </div>
                </div>

                {/* Enable / Disable Daily Limit */}
                <label
                    style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                        fontSize: 13,
                        fontWeight: 600,
                        cursor: "pointer",
                    }}
                >
                    <input
                        type="checkbox"
                        checked={form.enforceDailyLimit}
                        onChange={(e) =>
                            setForm((prev) => ({
                                ...prev,
                                enforceDailyLimit: e.target.checked,
                            }))
                        }
                    />
                    <span>Enable daily email send limit</span>
                </label>

                {/* Daily Limit Input */}
                <div
                    style={{ display: "flex", flexDirection: "column", gap: 6 }}
                >
                    <label
                        style={{
                            fontSize: 12,
                            fontWeight: 600,
                            color: "#334155",
                        }}
                    >
                        Max Emails Per Day
                    </label>
                    <input
                        type="number"
                        min={1}
                        max={10000}
                        value={form.dailyEmailLimit}
                        onChange={(e) =>
                            setForm((prev) => ({
                                ...prev,
                                dailyEmailLimit: e.target.value,
                            }))
                        }
                        disabled={!form.enforceDailyLimit}
                        style={{
                            padding: "8px 10px",
                            border: "1px solid #cbd5e1",
                            borderRadius: 6,
                            fontSize: 13,
                            maxWidth: 200,
                        }}
                    />
                    <span style={{ fontSize: 11, color: "#64748b" }}>
                        Example: 50, 100, or 500 emails/day (useful for Amazon
                        SES / SMTP warmup).
                    </span>
                </div>

                {/* Default Sender Name (Optional) */}
                <div
                    style={{ display: "flex", flexDirection: "column", gap: 6 }}
                >
                    <label
                        style={{
                            fontSize: 12,
                            fontWeight: 600,
                            color: "#334155",
                        }}
                    >
                        Default Sender Name (optional)
                    </label>
                    <input
                        type="text"
                        placeholder="e.g., DBVertex Outreach"
                        value={form.defaultSenderName || ""}
                        onChange={(e) =>
                            setForm((prev) => ({
                                ...prev,
                                defaultSenderName: e.target.value,
                            }))
                        }
                        style={{
                            padding: "8px 10px",
                            border: "1px solid #cbd5e1",
                            borderRadius: 6,
                            fontSize: 13,
                        }}
                    />
                </div>

                {form.enforceDailyLimit && remaining === 0 ? (
                    <div
                        style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 8,
                            fontSize: 12,
                            color: "#b91c1c",
                            background: "#fef2f2",
                            padding: "8px 12px",
                            borderRadius: 6,
                        }}
                    >
                        <AlertTriangle size={14} />
                        <span>
                            Aaj ki daily email limit poori ho chuki hai.
                        </span>
                    </div>
                ) : (
                    <div
                        style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 8,
                            fontSize: 12,
                            color: "#047857",
                            background: "#ecfdf5",
                            padding: "8px 12px",
                            borderRadius: 6,
                        }}
                    >
                        <ShieldCheck size={14} />
                        <span>
                            When will limit reached then email sent will be
                            failed.
                        </span>
                    </div>
                )}

                <div>
                    <button type="submit" className="btn btn-primary">
                        <Save size={14} />
                        Save Settings
                    </button>
                </div>
            </form>
        </div>
    );
}
