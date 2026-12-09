import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Award, Download, CheckCircle2, ShieldCheck, Languages } from "lucide-react";
import ErrorState from "../components/ui/ErrorState";
import PageLoader from "../components/ui/PageLoader";
import { downloadIncomeProofPdf, getFarmerCreditScore } from "../services/creditScore";
import { useLanguage } from "../context/LanguageContext";
import { getErrorMessage } from "../utils/errorMessage";

const GRADE_STYLES = {
  EXCELLENT: "bg-emerald-100 text-emerald-800 border-emerald-300",
  GOOD: "bg-teal-100 text-teal-800 border-teal-300",
  FAIR: "bg-amber-100 text-amber-800 border-amber-300",
  BUILDING: "bg-slate-100 text-slate-700 border-slate-300",
};

function FarmerCreditScorePage() {
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState(null);
  const { lang, toggleLang } = useLanguage();

  const isMr = lang === "mr";

  const loadScore = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const res = await getFarmerCreditScore();
      setData(res);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load dairy credit score"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadScore();
  }, [loadScore]);

  const handleDownloadPdf = async () => {
    try {
      setDownloading(true);
      await downloadIncomeProofPdf();
      toast.success(isMr ? "उत्पन्न प्रमाणपत्र PDF डाउनलोड झाले" : "Income Proof PDF downloaded");
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to download PDF"));
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return <PageLoader label="Calculating Dairy Credit Score…" />;
  }

  const factors = data
    ? [
        {
          label: isMr ? "दूध पुरवठा नियमितता (35%)" : "Delivery Consistency (35%)",
          value: data.consistencyScore,
          color: "bg-emerald-600",
        },
        {
          label: isMr ? "दूध गुणवत्ता - FAT/SNF (25%)" : "Milk Quality - FAT/SNF (25%)",
          value: data.qualityScore,
          color: "bg-teal-600",
        },
        {
          label: isMr ? "मासिक उत्पन्न स्थिरता (25%)" : "Income Stability (25%)",
          value: data.incomeStabilityScore,
          color: "bg-blue-600",
        },
        {
          label: isMr ? "खाद्य परतफेड शिस्त (15%)" : "Feed Repayment Discipline (15%)",
          value: data.repaymentScore,
          color: "bg-amber-600",
        },
      ]
    : [];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              {isMr ? "डेअरी क्रेडिट स्कोर व उत्पन्न प्रमाणपत्र" : "Dairy Credit Score & Income Proof"}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              {isMr
                ? "बँक कर्ज (KCC) आणि सेतू केंद्रासाठी तुमच्या ६ महिन्यांच्या दूध पुरवठ्याचा अधिकृत पुरावा."
                : "Official 6-month milk income proof and creditworthiness report for Bank / KCC / Setu."}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleLang}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Languages className="w-4 h-4" />
            <span>{isMr ? "English" : "मराठी"}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={downloading || !data}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold disabled:opacity-60"
          >
            <Download className="w-4 h-4" />
            <span>
              {downloading
                ? isMr ? "तयार होत आहे..." : "Generating..."
                : isMr ? "बँक उत्पन्न PDF डाउनलोड करा" : "Download Income Proof PDF"}
            </span>
          </button>
        </div>
      </div>

      <ErrorState message={error} onRetry={loadScore} />

      {!error && data && (
        <>
          {/* Score Hero + Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between space-y-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  {isMr ? "तुमचा डेअरी क्रेडिट स्कोर" : "Your Dairy Credit Score"}
                </p>
                <div className="flex items-baseline gap-2 mt-2">
                  <span className="text-5xl font-extrabold text-slate-900 dark:text-white">
                    {data.creditScore}
                  </span>
                  <span className="text-lg font-semibold text-slate-400">/ 900</span>
                </div>
                <span
                  className={`inline-block mt-3 px-3 py-1 rounded-full text-xs font-bold border ${
                    GRADE_STYLES[data.grade] || GRADE_STYLES.BUILDING
                  }`}
                >
                  {data.grade}
                </span>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2 text-xs font-semibold">
                {data.eligibleForKcc ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="text-emerald-700 dark:text-emerald-400">
                      {isMr
                        ? "KCC व यंत्र कर्ज शिफारसीसाठी पात्र"
                        : "Recommended for KCC & Equipment Loan"}
                    </span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4 text-slate-500 shrink-0" />
                    <span className="text-slate-600 dark:text-slate-400">
                      {isMr
                        ? "नियमित दूध पुरवठ्याने स्कोर वाढवा"
                        : "Deliver milk regularly to build score"}
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wide text-slate-700 dark:text-slate-300">
                {isMr ? "स्कोरचे ४ मुख्य घटक" : "4 Score Factors"}
              </h3>
              <div className="space-y-3">
                {factors.map((f) => (
                  <div key={f.label} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                      <span>{f.label}</span>
                      <span>{f.value}%</span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${f.color}`}
                        style={{ width: `${Math.min(100, Math.max(0, f.value))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 4 KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <p className="text-xs text-slate-500">{isMr ? "सरासरी मासिक उत्पन्न" : "Avg Monthly Income"}</p>
              <p className="text-xl font-bold text-emerald-600 mt-1">
                ₹{Number(data.avgMonthlyIncome || 0).toLocaleString("en-IN")}
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <p className="text-xs text-slate-500">{isMr ? "६ महिन्यांचे एकूण दूध" : "6-Month Total Milk"}</p>
              <p className="text-xl font-bold text-slate-900 dark:text-white mt-1">
                {data.totalLiters} L
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <p className="text-xs text-slate-500">{isMr ? "सरासरी गुणवत्ता" : "Avg Quality"}</p>
              <p className="text-xl font-bold text-slate-900 dark:text-white mt-1">
                {data.avgFat}% / {data.avgSnf}%
              </p>
            </div>
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <p className="text-xs text-slate-500">{isMr ? "बाकी खाद्य रक्कम" : "Outstanding Feed"}</p>
              <p className="text-xl font-bold text-slate-900 dark:text-white mt-1">
                ₹{Number(data.outstandingFeedBalance || 0).toLocaleString("en-IN")}
              </p>
            </div>
          </div>

          {/* 6-Month Table */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {isMr ? "मासिक दूध उत्पन्न तक्ता (६ महिने)" : "6-Month Milk Income Statement"}
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="text-left px-4 py-3 font-semibold text-slate-600 dark:text-slate-300">{isMr ? "महिना" : "Month"}</th>
                    <th className="text-center px-4 py-3 font-semibold text-slate-600 dark:text-slate-300">{isMr ? "दिवस" : "Days"}</th>
                    <th className="text-right px-4 py-3 font-semibold text-slate-600 dark:text-slate-300">{isMr ? "लिटर" : "Liters"}</th>
                    <th className="text-right px-4 py-3 font-semibold text-slate-600 dark:text-slate-300">FAT %</th>
                    <th className="text-right px-4 py-3 font-semibold text-slate-600 dark:text-slate-300">{isMr ? "एकूण (₹)" : "Gross (₹)"}</th>
                    <th className="text-right px-4 py-3 font-semibold text-slate-600 dark:text-slate-300">{isMr ? "खाद्य कपात (₹)" : "Feed Ded. (₹)"}</th>
                    <th className="text-right px-4 py-3 font-semibold text-slate-600 dark:text-slate-300">{isMr ? "निव्वळ जमा (₹)" : "Net Paid (₹)"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {data.monthlyBreakdown.map((row) => (
                    <tr key={row.monthLabel} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{row.monthLabel}</td>
                      <td className="px-4 py-3 text-center text-slate-600 dark:text-slate-300">{row.deliveryDays}</td>
                      <td className="px-4 py-3 text-right text-slate-700 dark:text-slate-300">{row.totalLiters}</td>
                      <td className="px-4 py-3 text-right text-slate-700 dark:text-slate-300">{row.avgFat}%</td>
                      <td className="px-4 py-3 text-right font-medium text-slate-900 dark:text-white">₹{row.grossAmount}</td>
                      <td className="px-4 py-3 text-right text-slate-600 dark:text-slate-400">₹{row.feedDeduction}</td>
                      <td className="px-4 py-3 text-right font-semibold text-emerald-600">₹{row.netPaid}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default FarmerCreditScorePage;
