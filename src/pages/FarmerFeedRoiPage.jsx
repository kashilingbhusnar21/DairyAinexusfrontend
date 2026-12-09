import { useCallback, useEffect, useState } from "react";
import { TrendingUp, AlertTriangle, CheckCircle2, Info } from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import ErrorState from "../components/ui/ErrorState";
import PageLoader from "../components/ui/PageLoader";
import { getFarmerFeedRoi } from "../services/feedRoi";
import { useLanguage } from "../context/LanguageContext";
import { getErrorMessage } from "../utils/errorMessage";

const PERIOD_OPTIONS = [
  { months: 1, en: "1 Month", mr: "१ महिना" },
  { months: 3, en: "3 Months", mr: "३ महिने" },
  { months: 6, en: "6 Months", mr: "६ महिने" },
];

function FarmerFeedRoiPage() {
  const { lang } = useLanguage();
  const isMr = lang === "mr";
  const [months, setMonths] = useState(6);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [data, setData] = useState(null);

  const loadRoi = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const res = await getFarmerFeedRoi(months);
      setData(res);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load Feed-to-Milk ROI"));
    } finally {
      setLoading(false);
    }
  }, [months]);

  useEffect(() => {
    loadRoi();
  }, [loadRoi]);

  if (loading) {
    return <PageLoader label="Calculating Feed-to-Milk ROI…" />;
  }

  const chartData = (data?.monthlyBreakdown || []).map((row) => ({
    month: row.monthLabel,
    [isMr ? "दूध उत्पन्न (₹)" : "Milk Income (₹)"]: Number(row.milkIncome || 0),
    [isMr ? "खाद्य खर्च (₹)" : "Feed Cost (₹)"]: Number(row.feedCost || 0),
    [isMr ? "निव्वळ नफा (₹)" : "Net Profit (₹)"]: Number(row.netProfit || 0),
  }));

  const incomeKey = isMr ? "दूध उत्पन्न (₹)" : "Milk Income (₹)";
  const feedKey = isMr ? "खाद्य खर्च (₹)" : "Feed Cost (₹)";
  const profitKey = isMr ? "निव्वळ नफा (₹)" : "Net Profit (₹)";

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              {isMr ? "पशुखाद्य ते दूध नफा विश्लेषण (ROI)" : "Feed-to-Milk ROI Dashboard"}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              {isMr
                ? "तुमच्या पशुखाद्य खर्चाच्या तुलनेत दुधातून मिळालेला निव्वळ नफा आणि प्रति लिटर खर्च पहा."
                : "Compare your cattle feed spending against milk earnings, net profit, and cost per liter."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {PERIOD_OPTIONS.map((opt) => (
            <button
              key={opt.months}
              type="button"
              onClick={() => setMonths(opt.months)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                months === opt.months
                  ? "bg-emerald-600 text-white"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200"
              }`}
            >
              {isMr ? opt.mr : opt.en}
            </button>
          ))}
        </div>
      </div>

      <ErrorState message={error} onRetry={loadRoi} />

      {!error && data && (
        <>
          {/* Smart Insight Banner */}
          {data.insightLevel === "HIGH_FEED_COST" ? (
            <div className="flex items-start gap-3 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-4 text-amber-900 dark:text-amber-200">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-bold">
                  {isMr
                    ? `खाद्य खर्च जास्त आहे (${data.feedToIncomePercent}% दूध उत्पन्नाच्या)`
                    : `High Feed Cost Alert (${data.feedToIncomePercent}% of Milk Income)`}
                </p>
                <p className="mt-0.5">
                  {isMr
                    ? "हिरवा चारा, मुरघास आणि खनिज मिश्रण संतुलित केल्यास खाद्य खर्च कमी होऊन नफा वाढू शकतो."
                    : "Balancing green fodder, silage, and mineral mix can reduce feed cost and improve your net margin."}
                </p>
              </div>
            </div>
          ) : data.insightLevel === "HEALTHY" ? (
            <div className="flex items-start gap-3 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/80 dark:bg-emerald-950/40 p-4 text-emerald-900 dark:text-emerald-200">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-bold">
                  {isMr
                    ? `चांगला नफा! खाद्यावर खर्च केलेल्या प्रत्येक ₹१ मागे ₹${data.returnPerRupeeFeed} दूध उत्पन्न`
                    : `Healthy Margin! You earned ₹${data.returnPerRupeeFeed} in milk for every ₹1 spent on feed`}
                </p>
                <p className="mt-0.5">
                  {isMr
                    ? `तुमचा खाद्य खर्च दूध उत्पन्नाच्या ${data.feedToIncomePercent}% आहे.`
                    : `Your feed cost is ${data.feedToIncomePercent}% of your total milk income.`}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-4 text-slate-700 dark:text-slate-300">
              <Info className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" />
              <p className="text-sm">
                {isMr
                  ? "या कालावधीसाठी दूध किंवा पशुखाद्य नोंद अद्याप उपलब्ध नाही."
                  : "No milk or feed records found for this period yet."}
              </p>
            </div>
          )}

          {/* 4 KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <p className="text-xs text-slate-500">{isMr ? "एकूण दूध उत्पन्न" : "Total Milk Income"}</p>
              <p className="text-xl font-bold text-slate-900 dark:text-white mt-1">
                ₹{Number(data.totalMilkIncome || 0).toLocaleString("en-IN")}
              </p>
              <p className="text-xs text-slate-500 mt-1">{data.totalMilkLiters} L</p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <p className="text-xs text-slate-500">{isMr ? "एकूण पशुखाद्य खर्च" : "Total Feed Cost"}</p>
              <p className="text-xl font-bold text-amber-600 mt-1">
                ₹{Number(data.totalFeedCost || 0).toLocaleString("en-IN")}
              </p>
              <p className="text-xs text-slate-500 mt-1">{data.feedToIncomePercent}% {isMr ? "उत्पन्नाच्या" : "of income"}</p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <p className="text-xs text-slate-500">{isMr ? "निव्वळ नफा" : "Net Profit"}</p>
              <p className={`text-xl font-bold mt-1 ${Number(data.netProfit) >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                ₹{Number(data.netProfit || 0).toLocaleString("en-IN")}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                {isMr ? `₹१ खाद्यामागे ₹${data.returnPerRupeeFeed}` : `₹${data.returnPerRupeeFeed} per ₹1 feed`}
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <p className="text-xs text-slate-500">{isMr ? "प्रति लिटर खाद्य खर्च" : "Feed Cost / Liter"}</p>
              <p className="text-xl font-bold text-slate-900 dark:text-white mt-1">
                ₹{data.feedCostPerLiter} / L
              </p>
              <p className="text-xs text-slate-500 mt-1">{isMr ? "सरासरी खर्च" : "Average cost"}</p>
            </div>
          </div>

          {/* Chart + Feed Categories */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <h3 className="text-base font-bold text-slate-900 dark:text-white mb-4">
                {isMr ? "मासिक दूध उत्पन्न विरुद्ध खाद्य खर्च" : "Monthly Milk Income vs. Feed Cost"}
              </h3>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey={incomeKey} fill="#059669" radius={[4, 4, 0, 0]} />
                    <Bar dataKey={feedKey} fill="#d97706" radius={[4, 4, 0, 0]} />
                    <Bar dataKey={profitKey} fill="#0284c7" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {isMr ? "पशुखाद्य प्रकारानुसार खर्च" : "Feed Spend Breakdown"}
              </h3>
              {(data.feedCategories || []).length === 0 ? (
                <p className="text-sm text-slate-500">
                  {isMr ? "पशुखाद्य खरेदी नोंद नाही" : "No feed purchases in this period"}
                </p>
              ) : (
                <div className="space-y-3">
                  {data.feedCategories.map((cat) => (
                    <div key={cat.feedType} className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-300">
                        <span>{cat.feedType.replaceAll("_", " ")}</span>
                        <span>₹{Number(cat.totalSpent).toLocaleString("en-IN")} ({cat.sharePercent}%)</span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-amber-500 rounded-full"
                          style={{ width: `${Math.min(100, Number(cat.sharePercent))}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Monthly Table */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {isMr ? "मासिक नफा व खर्च तक्ता" : "Monthly ROI Breakdown"}
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="text-left px-4 py-3 font-semibold text-slate-600 dark:text-slate-300">{isMr ? "महिना" : "Month"}</th>
                    <th className="text-right px-4 py-3 font-semibold text-slate-600 dark:text-slate-300">{isMr ? "दूध (लि.)" : "Milk (L)"}</th>
                    <th className="text-right px-4 py-3 font-semibold text-slate-600 dark:text-slate-300">{isMr ? "दूध उत्पन्न (₹)" : "Milk Income (₹)"}</th>
                    <th className="text-right px-4 py-3 font-semibold text-slate-600 dark:text-slate-300">{isMr ? "खाद्य खर्च (₹)" : "Feed Cost (₹)"}</th>
                    <th className="text-right px-4 py-3 font-semibold text-slate-600 dark:text-slate-300">{isMr ? "निव्वळ नफा (₹)" : "Net Profit (₹)"}</th>
                    <th className="text-right px-4 py-3 font-semibold text-slate-600 dark:text-slate-300">{isMr ? "खर्च/लिटर" : "Cost/L"}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {data.monthlyBreakdown.map((row) => (
                    <tr key={row.monthLabel} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">{row.monthLabel}</td>
                      <td className="px-4 py-3 text-right text-slate-700 dark:text-slate-300">{row.milkLiters}</td>
                      <td className="px-4 py-3 text-right text-slate-900 dark:text-white">₹{row.milkIncome}</td>
                      <td className="px-4 py-3 text-right text-amber-600">₹{row.feedCost}</td>
                      <td className={`px-4 py-3 text-right font-semibold ${Number(row.netProfit) >= 0 ? "text-emerald-600" : "text-red-600"}`}>
                        ₹{row.netProfit}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-600 dark:text-slate-400">₹{row.feedCostPerLiter}</td>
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

export default FarmerFeedRoiPage;
