import { useCallback, useEffect, useMemo, useState } from "react";
import { Landmark, Languages } from "lucide-react";
import ErrorState from "../components/ui/ErrorState";
import PageLoader from "../components/ui/PageLoader";
import SchemeSubsidyCard from "../components/schemes/SchemeSubsidyCard";
import { getFarmerSchemes } from "../services/schemes";
import { getVendors } from "../services/vendors";
import { useLanguage } from "../context/LanguageContext";
import { getErrorMessage } from "../utils/errorMessage";

const CATEGORIES = [
  { id: "ALL", en: "All Schemes", mr: "सर्व योजना" },
  { id: "EQUIPMENT", en: "Equipment & Cattle", mr: "यंत्रसामग्री व जनावरे" },
  { id: "LOAN", en: "Bank Loan (KCC)", mr: "बँक कर्ज (KCC)" },
  { id: "CATTLE_SHED", en: "Cattle Shed", mr: "गोठा बांधकाम" },
  { id: "INSURANCE", en: "Insurance", mr: "पशुधन विमा" },
  { id: "FODDER", en: "Fodder & Chaff", mr: "वैरण व कुट्टी" },
  { id: "BREED", en: "Breed & AI", mr: "पैदास व कृत्रिम रेतन" },
];

function FarmerSchemesPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [schemes, setSchemes] = useState([]);
  const [setuVendors, setSetuVendors] = useState([]);
  const { lang, toggleLang } = useLanguage();
  const [activeCategory, setActiveCategory] = useState("ALL");

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const [schemesData, vendorsData] = await Promise.all([
        getFarmerSchemes(),
        getVendors().catch(() => []),
      ]);
      setSchemes(schemesData || []);
      setSetuVendors(
        (vendorsData || []).filter((v) => v.active && v.vendorType === "SETU_CSC")
      );
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load government schemes"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredSchemes = useMemo(() => {
    if (activeCategory === "ALL") return schemes;
    return schemes.filter((s) => s.category === activeCategory);
  }, [schemes, activeCategory]);

  if (loading) {
    return <PageLoader label="Loading government schemes…" />;
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Landmark className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              {lang === "mr" ? "सरकारी योजना व अनुदान माहिती" : "Government Schemes & Subsidies"}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              {lang === "mr"
                ? "योजनेची माहिती, आवश्यक कागदपत्रे पहा आणि अधिकृत पोर्टलवर किंवा जवळच्या सेतू केंद्रावर अर्ज करा."
                : "View scheme benefits, required documents, and apply via official portals or your nearest Setu / CSC center."}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={toggleLang}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 text-sm font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-900/50 shrink-0"
        >
          <Languages className="w-4 h-4" />
          <span>{lang === "mr" ? "Switch to English" : "मराठीत पहा"}</span>
        </button>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setActiveCategory(cat.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-colors ${
              activeCategory === cat.id
                ? "bg-emerald-600 text-white shadow-xs"
                : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
          >
            {lang === "mr" ? cat.mr : cat.en}
          </button>
        ))}
      </div>

      <ErrorState
        message={error}
        onRetry={() => {
          loadData();
        }}
      />

      {!error && (
        <div className="space-y-4">
          {filteredSchemes.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 text-center text-slate-500">
              {lang === "mr" ? "या विभागात योजना उपलब्ध नाहीत." : "No schemes found in this category."}
            </div>
          ) : (
            filteredSchemes.map((scheme) => (
              <SchemeSubsidyCard
                key={scheme.id}
                scheme={scheme}
                lang={lang}
                setuVendors={setuVendors}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
}

export default FarmerSchemesPage;
