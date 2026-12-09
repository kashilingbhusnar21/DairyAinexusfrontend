import { useCallback, useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  UserPlus,
  Search,
  IndianRupee,
  Edit2,
  Trash2,
  RotateCcw,
  CheckCircle2,
  Clock,
  AlertCircle,
  Power,
} from "lucide-react";
import ErrorState from "../components/ui/ErrorState";
import PageLoader from "../components/ui/PageLoader";
import {
  getEmployees,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  activateEmployee,
  deactivateEmployee,
  recordEmployeeSalaryPayment,
  resetEmployeeMonthlyPayments,
} from "../services/employees";
import { getErrorMessage } from "../utils/errorMessage";
import { todayISO } from "../utils/dateUtils";

const ROLES = [
  "Milk Collector",
  "Lab / Fat Tester",
  "Delivery Staff",
  "Plant Operator",
  "Accountant",
  "Helper",
  "Manager",
];

const SHIFTS = [
  { value: "MORNING", label: "Morning" },
  { value: "EVENING", label: "Evening" },
  { value: "FULL_DAY", label: "Full Day" },
];

const EMPTY_FORM = {
  fullName: "",
  phone: "",
  role: "Milk Collector",
  shift: "FULL_DAY",
  joiningDate: todayISO(),
  monthlySalary: "",
  paidAmount: "0",
};

const formatINR = (val) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(val || 0));

function AdminEmployeesPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [employees, setEmployees] = useState([]);
  const [statusFilter, setStatusFilter] = useState("ACTIVE"); // ACTIVE | INACTIVE | ALL
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  // Add / Edit modal
  const [showModal, setShowModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  // Pay salary modal
  const [payTarget, setPayTarget] = useState(null);
  const [payAmount, setPayAmount] = useState("");
  const [paying, setPaying] = useState(false);

  // Reset month
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  const loadEmployees = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const activeParam =
        statusFilter === "ACTIVE" ? true : statusFilter === "INACTIVE" ? false : undefined;
      const data = await getEmployees({ active: activeParam, q: debouncedSearch });
      setEmployees(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load employees"));
    } finally {
      setLoading(false);
    }
  }, [statusFilter, debouncedSearch]);

  useEffect(() => {
    loadEmployees();
  }, [loadEmployees]);

  const filteredEmployees = useMemo(() => {
    if (roleFilter === "ALL") return employees;
    return employees.filter((e) => e.role === roleFilter);
  }, [employees, roleFilter]);

  const summary = useMemo(() => {
    return filteredEmployees.reduce(
      (acc, emp) => {
        const salary = Number(emp.monthlySalary || 0);
        const paid = Number(emp.paidAmount || 0);
        const pending = Number(emp.pendingBalance ?? salary - paid);
        acc.total += 1;
        if (emp.active) acc.active += 1;
        acc.totalSalary += salary;
        acc.totalPaid += paid;
        acc.netBalance += pending;
        return acc;
      },
      { total: 0, active: 0, totalSalary: 0, totalPaid: 0, netBalance: 0 }
    );
  }, [filteredEmployees]);

  const openModal = (emp = null) => {
    if (emp) {
      setEditingEmployee(emp);
      setForm({
        fullName: emp.fullName || "",
        phone: emp.phone || "",
        role: emp.role || "Milk Collector",
        shift: emp.shift || "FULL_DAY",
        joiningDate: emp.joiningDate || todayISO(),
        monthlySalary: String(emp.monthlySalary ?? ""),
        paidAmount: String(emp.paidAmount ?? "0"),
      });
    } else {
      setEditingEmployee(null);
      setForm({ ...EMPTY_FORM, joiningDate: todayISO() });
    }
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingEmployee(null);
    setForm(EMPTY_FORM);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        role: form.role,
        shift: form.shift,
        joiningDate: form.joiningDate || null,
        monthlySalary: Number(form.monthlySalary || 0),
        paidAmount: Number(form.paidAmount || 0),
      };
      if (editingEmployee) {
        await updateEmployee(editingEmployee.id, payload);
        toast.success("Employee updated successfully");
      } else {
        await createEmployee(payload);
        toast.success("Employee added successfully");
      }
      closeModal();
      loadEmployees();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to save employee"));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (emp) => {
    if (!window.confirm(`Delete employee "${emp.fullName}" permanently?`)) return;
    try {
      await deleteEmployee(emp.id);
      toast.success("Employee deleted");
      loadEmployees();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to delete employee"));
    }
  };

  const handleToggleActive = async (emp) => {
    try {
      if (emp.active) {
        await deactivateEmployee(emp.id);
        toast.success(`${emp.fullName} marked Inactive`);
      } else {
        await activateEmployee(emp.id);
        toast.success(`${emp.fullName} marked Active`);
      }
      loadEmployees();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to update status"));
    }
  };

  const openPayModal = (emp) => {
    setPayTarget(emp);
    const pending = Number(emp.pendingBalance ?? 0);
    setPayAmount(pending > 0 ? String(pending) : "");
  };

  const handlePaySubmit = async (e) => {
    e.preventDefault();
    if (!payTarget) return;
    const amt = Number(payAmount);
    if (!amt || amt <= 0) {
      toast.error("Enter an amount greater than 0");
      return;
    }
    setPaying(true);
    try {
      await recordEmployeeSalaryPayment(payTarget.id, amt);
      toast.success(`Recorded ${formatINR(amt)} payment for ${payTarget.fullName}`);
      setPayTarget(null);
      setPayAmount("");
      loadEmployees();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to record payment"));
    } finally {
      setPaying(false);
    }
  };

  const handleResetMonth = async () => {
    if (
      !window.confirm(
        "Start a new salary month for all active employees? Paid amounts will reset to ₹0 (any overpaid advance will carry forward)."
      )
    ) {
      return;
    }
    setResetting(true);
    try {
      await resetEmployeeMonthlyPayments(true);
      toast.success("Monthly salary cycle reset (advances carried forward)");
      loadEmployees();
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to reset monthly cycle"));
    } finally {
      setResetting(false);
    }
  };

  const renderBalanceBadge = (pendingVal) => {
    const val = Number(pendingVal || 0);
    if (val > 0) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
          <Clock size={12} />
          {formatINR(val)} Pending
        </span>
      );
    }
    if (val < 0) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300">
          <AlertCircle size={12} />
          -{formatINR(Math.abs(val))} Advance
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
        <CheckCircle2 size={12} />
        Settled
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Manage Employees
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Store dairy staff details and track monthly salary, pending dues, and advances separately.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleResetMonth}
            disabled={resetting}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
          >
            <RotateCcw size={16} />
            {resetting ? "Resetting..." : "New Month Reset"}
          </button>
          <button
            type="button"
            onClick={() => openModal()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm shadow-emerald-600/20 transition-colors"
          >
            <UserPlus size={17} />
            Add Employee
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Staff Listed
          </p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
            {summary.total}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">{summary.active} Active</p>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Monthly Salary Total
          </p>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
            {formatINR(summary.totalSalary)}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">Fixed payroll</p>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Total Paid
          </p>
          <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
            {formatINR(summary.totalPaid)}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">Disbursed this cycle</p>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Net Balance
          </p>
          <p
            className={`text-2xl font-bold mt-1 ${
              summary.netBalance > 0
                ? "text-amber-600 dark:text-amber-400"
                : summary.netBalance < 0
                ? "text-sky-600 dark:text-sky-400"
                : "text-emerald-600 dark:text-emerald-400"
            }`}
          >
            {formatINR(summary.netBalance)}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            {summary.netBalance > 0
              ? "Pending to pay"
              : summary.netBalance < 0
              ? "Net advance given"
              : "All settled"}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, phone, or role..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-800 dark:text-slate-200"
          >
            <option value="ALL">All Roles</option>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-1">
            {[
              { key: "ACTIVE", label: "Active" },
              { key: "INACTIVE", label: "Inactive" },
              { key: "ALL", label: "All" },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  statusFilter === tab.key
                    ? "bg-emerald-600 text-white"
                    : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <PageLoader message="Loading employees..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadEmployees} />
      ) : filteredEmployees.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-10 text-center">
          <p className="text-slate-600 dark:text-slate-300 font-medium">
            No employees found.
          </p>
          <p className="text-sm text-slate-400 mt-1">
            Click &ldquo;Add Employee&rdquo; to register your dairy staff.
          </p>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">Employee</th>
                  <th className="px-4 py-3 font-semibold">Role & Shift</th>
                  <th className="px-4 py-3 font-semibold">Monthly Salary</th>
                  <th className="px-4 py-3 font-semibold">Paid</th>
                  <th className="px-4 py-3 font-semibold">Pending / Advance</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredEmployees.map((emp) => (
                  <tr
                    key={emp.id}
                    className={`hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors ${
                      !emp.active ? "opacity-60" : ""
                    }`}
                  >
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {emp.fullName}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {emp.phone}
                        {emp.joiningDate ? ` • Joined ${emp.joiningDate}` : ""}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-slate-800 dark:text-slate-200">
                        {emp.role}
                      </div>
                      <div className="text-xs text-slate-500">
                        {SHIFTS.find((s) => s.value === emp.shift)?.label || emp.shift}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-slate-900 dark:text-white">
                      {formatINR(emp.monthlySalary)}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-emerald-700 dark:text-emerald-400">
                      {formatINR(emp.paidAmount)}
                    </td>
                    <td className="px-4 py-3.5">
                      {renderBalanceBadge(emp.pendingBalance)}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openPayModal(emp)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-xs font-semibold transition-colors"
                          title="Record Salary / Advance Payment"
                        >
                          <IndianRupee size={13} />
                          Pay
                        </button>
                        <button
                          type="button"
                          onClick={() => openModal(emp)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                          title="Edit Employee"
                        >
                          <Edit2 size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleActive(emp)}
                          className={`p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 ${
                            emp.active
                              ? "text-amber-600 dark:text-amber-400"
                              : "text-emerald-600 dark:text-emerald-400"
                          }`}
                          title={emp.active ? "Deactivate" : "Activate"}
                        >
                          <Power size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(emp)}
                          className="p-1.5 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          title="Delete Employee"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 w-full max-w-lg p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">
              {editingEmployee ? "Edit Employee" : "Add New Employee"}
            </h2>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    placeholder="e.g. Ramesh Patil"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="e.g. 9876543210"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Role / Designation *
                  </label>
                  <select
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Shift
                  </label>
                  <select
                    value={form.shift}
                    onChange={(e) => setForm({ ...form, shift: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                  >
                    {SHIFTS.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Fixed Monthly Salary (₹) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={form.monthlySalary}
                    onChange={(e) => setForm({ ...form, monthlySalary: e.target.value })}
                    placeholder="e.g. 15000"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Paid Amount (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.paidAmount}
                    onChange={(e) => setForm({ ...form, paidAmount: e.target.value })}
                    placeholder="0"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Joining Date
                  </label>
                  <input
                    type="date"
                    value={form.joiningDate}
                    onChange={(e) => setForm({ ...form, joiningDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-600 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold disabled:opacity-50"
                >
                  {saving ? "Saving..." : editingEmployee ? "Update Employee" : "Save Employee"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Pay Salary Modal */}
      {payTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 w-full max-w-md p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Pay Salary — {payTarget.fullName}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Monthly Salary: {formatINR(payTarget.monthlySalary)} • Already Paid:{" "}
              {formatINR(payTarget.paidAmount)}
            </p>
            <form onSubmit={handlePaySubmit} className="space-y-4 mt-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  Amount to Pay Now (₹) *
                </label>
                <input
                  type="number"
                  min="1"
                  step="0.01"
                  required
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  placeholder="Enter amount (e.g. 10000)"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
                  autoFocus
                />
                <p className="text-xs text-slate-400 mt-1.5">
                  Paying more than the pending amount automatically records as Advance (negative balance).
                </p>
              </div>
              <div className="flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setPayTarget(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-600 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={paying}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold disabled:opacity-50"
                >
                  {paying ? "Recording..." : "Confirm Payment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminEmployeesPage;
