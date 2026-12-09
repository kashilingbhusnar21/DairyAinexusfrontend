import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AlertTriangle, XCircle, Check } from "lucide-react";
import {
  createMilkCollection,
  getMilkCollection,
  listDailyCollections,
  updateMilkCollection,
} from "../services/milkCollections";
import ErrorState from "../components/ui/ErrorState";
import FarmerSelect from "../components/ui/FarmerSelect";
import { getErrorMessage } from "../utils/errorMessage";
import { getOperationalRecordDateWindow } from "../utils/recordDateWindow";
import { todayISO } from "../utils/dateUtils";

function MilkCollectionFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const operationalDateWindow = getOperationalRecordDateWindow();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [duplicateModal, setDuplicateModal] = useState({
    isOpen: false,
    existing: null,
    pendingPayload: null,
  });
  const [formData, setFormData] = useState({
    farmerId: "",
    quantityLiters: "",
    fatPercentage: "",
    snfPercentage: "",
    date: todayISO(),
    shift: "MORNING"
  });

  useEffect(() => {
    if (id) {
      setLoading(true);
      getMilkCollection(id)
        .then(response => {
          const collection = response;
          setFormData({
            farmerId: collection.farmerId,
            quantityLiters: collection.quantityLiters,
            fatPercentage: collection.fatPercentage,
            snfPercentage: collection.snfPercentage,
            date: collection.date,
            shift: collection.shift
          });
        })
        .catch(() => setError("Failed to fetch milk collection"))
        .finally(() => setLoading(false));
    }
  }, [id]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    setError("");
  };

  const executeSave = async (payload) => {
    setLoading(true);
    setError("");
    try {
      if (id) {
        await updateMilkCollection(id, payload);
      } else {
        await createMilkCollection(payload);
      }
      setDuplicateModal({ isOpen: false, existing: null, pendingPayload: null });
      navigate("/milk-collections");
    } catch (err) {
      setError(getErrorMessage(err, "Failed to save milk collection"));
      setDuplicateModal({ isOpen: false, existing: null, pendingPayload: null });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const qty = Number(formData.quantityLiters);
    const fat = Number(formData.fatPercentage);
    const snf = Number(formData.snfPercentage);

    if (isNaN(qty) || qty < 0.1 || qty > 1000) {
      setError("Validation Error: Quantity must be between 0.10 and 1000.00 Liters.");
      return;
    }
    if (isNaN(fat) || fat < 2.0 || fat > 12.0) {
      setError("Validation Error: FAT % must be between 2.0% and 12.0% (e.g. 3.5% - 8.5%).");
      return;
    }
    if (isNaN(snf) || snf < 6.0 || snf > 12.0) {
      setError("Validation Error: SNF % must be between 6.0% and 12.0% (standard is 8.0% - 9.5%).");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const dailyList = await listDailyCollections(formData.date);
      const existingEntry = (Array.isArray(dailyList) ? dailyList : []).find(
        (c) =>
          Number(c.farmerId) === Number(formData.farmerId) &&
          c.shift === formData.shift &&
          (!id || Number(c.id) !== Number(id))
      );

      if (existingEntry) {
        setLoading(false);
        setDuplicateModal({
          isOpen: true,
          existing: existingEntry,
          pendingPayload: { ...formData },
        });
        return;
      }
    } catch {
      // If pre-check fails, fall through to normal save
    }

    await executeSave(formData);
  };

  if (error && !formData.farmerId) return <ErrorState message={error} />;

  return (
    <main className="max-w-2xl mx-auto">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-slate-800">
          {id ? "Edit Milk Collection" : "Add Milk Collection"}
        </h2>
        <p className="text-slate-600 mt-2">
          {id ? "Update milk collection details" : "Record new milk collection"}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-800">{error}</p>
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-6">
          <FarmerSelect
            name="farmerId"
            value={formData.farmerId}
            onChange={handleChange}
            required
            label="Farmer"
          />

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Collection Date *
            </label>
            <input
              type="date"
              name="date"
              value={formData.date}
              onChange={handleChange}
              min={!id ? operationalDateWindow.min : undefined}
              max={!id ? operationalDateWindow.max : undefined}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Shift *
            </label>
            <select
              name="shift"
              value={formData.shift}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              required
            >
              <option value="MORNING">Morning</option>
              <option value="EVENING">Evening</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Quantity (Liters) * <span className="text-xs text-slate-400 font-normal">(0.1 - 1000 L)</span>
            </label>
            <input
              type="number"
              step="0.01"
              min="0.1"
              max="1000"
              name="quantityLiters"
              value={formData.quantityLiters}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              placeholder="0.00"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Fat (%) * <span className="text-xs text-slate-400 font-normal">(2.0% - 12.0%)</span>
            </label>
            <input
              type="number"
              step="0.01"
              min="2.0"
              max="12.0"
              name="fatPercentage"
              value={formData.fatPercentage}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              placeholder="0.00"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              SNF (%) * <span className="text-xs text-slate-400 font-normal">(6.0% - 12.0%)</span>
            </label>
            <input
              type="number"
              step="0.01"
              min="6.0"
              max="12.0"
              name="snfPercentage"
              value={formData.snfPercentage}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              placeholder="0.00"
              required
            />
          </div>
        </div>

        <div className="flex gap-4">
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Saving..." : (id ? "Update" : "Save")}
          </button>
          <button
            type="button"
            onClick={() => navigate("/milk-collections")}
            className="px-6 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50"
          >
            Cancel
          </button>
        </div>
      </form>

      {/* Duplicate Milk Collection Confirmation Modal */}
      {duplicateModal.isOpen && duplicateModal.existing && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border-2 border-amber-500/80 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500" />

            <div className="flex items-start gap-3.5">
              <div className="p-2.5 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 shrink-0">
                <AlertTriangle size={22} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Duplicate Milk Entry Detected
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                  A milk collection entry already exists for{" "}
                  <strong className="text-emerald-700 dark:text-emerald-400">
                    Farmer #{duplicateModal.existing.farmerId} (
                    {duplicateModal.existing.farmerName || "Farmer"})
                  </strong>{" "}
                  on <span className="font-semibold">{formData.date}</span> for{" "}
                  <span className="text-amber-600 dark:text-amber-400 font-bold uppercase">
                    {formData.shift}
                  </span>{" "}
                  shift.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mt-5">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <div className="text-[11px] font-bold uppercase text-slate-400 mb-1">
                  Existing Entry
                </div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  {duplicateModal.existing.quantityLiters} L
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  FAT: {duplicateModal.existing.fatPercentage}% | SNF:{" "}
                  {duplicateModal.existing.snfPercentage}%
                </div>
                <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mt-1">
                  Amount: ₹{Number(duplicateModal.existing.totalAmount || 0).toFixed(2)}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-300 dark:border-amber-500/40">
                <div className="text-[11px] font-bold uppercase text-amber-600 dark:text-amber-400 mb-1">
                  New Manual Entry
                </div>
                <div className="text-sm font-bold text-slate-900 dark:text-amber-100">
                  {duplicateModal.pendingPayload?.quantityLiters} L
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  FAT: {duplicateModal.pendingPayload?.fatPercentage}% | SNF:{" "}
                  {duplicateModal.pendingPayload?.snfPercentage}%
                </div>
                <div className="text-[11px] text-amber-600 dark:text-amber-400 mt-1 italic">
                  (Awaiting Confirmation)
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                type="button"
                onClick={() =>
                  setDuplicateModal({ isOpen: false, existing: null, pendingPayload: null })
                }
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <XCircle size={15} />
                Cancel
              </button>
              <button
                type="button"
                onClick={() => executeSave(duplicateModal.pendingPayload)}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold disabled:opacity-50"
              >
                <Check size={15} />
                {loading ? "Saving..." : "Confirm & Save Anyway"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default MilkCollectionFormPage;
