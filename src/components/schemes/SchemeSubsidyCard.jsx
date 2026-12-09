import { useState } from "react";
import toast from "react-hot-toast";
import { Download, ExternalLink, FileCheck2, MapPin, Phone, Landmark } from "lucide-react";
import { downloadIncomeProofPdf } from "../../services/creditScore";

const CATEGORY_LABELS = {
  LOAN: { en: "Bank Loan", mr: "बँक कर्ज" },
  EQUIPMENT: { en: "Equipment & Cattle", mr: "यंत्रसामग्री व जनावरे" },
  INSURANCE: { en: "Insurance", mr: "पशुधन विमा" },
  CATTLE_SHED: { en: "Cattle Shed", mr: "गोठा बांधकाम" },
  FODDER: { en: "Fodder & Feed", mr: "वैरण व खाद्य" },
  BREED: { en: "Breed & AI", mr: "पैदास व कृत्रिम रेतन" },
};

function SchemeSubsidyCard({ scheme, lang = "mr", setuVendors = [], recommended = false }) {
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const isMr = lang === "mr";

  const handleDownloadProof = async () => {
    try {
      setDownloadingPdf(true);
      await downloadIncomeProofPdf();
      toast.success(isMr ? "दूध उत्पन्न प्रमाणपत्र PDF डाउनलोड झाले" : "Milk Income Proof PDF downloaded");
    } catch {
      toast.error(isMr ? "PDF डाउनलोड करता आले नाही" : "Failed to download PDF");
    } finally {
      setDownloadingPdf(false);
    }
  };
  const title = isMr ? scheme.titleMr : scheme.titleEn;
  const summary = isMr ? scheme.summaryMr : scheme.summaryEn;
  const benefit = isMr ? scheme.benefitMr : scheme.benefitEn;
  const docsRaw = isMr ? scheme.requiredDocsMr : scheme.requiredDocsEn;
  const docs = (docsRaw || "")
    .split("|")
    .map((d) => d.trim())
    .filter(Boolean);

  const catLabel = CATEGORY_LABELS[scheme.category]?.[lang] || scheme.category;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1 flex-1 min-w-[220px]">
          <div className="flex flex-wrap items-center gap-2">
            {recommended && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
                {isMr ? "★ या यंत्रासाठी उपयुक्त" : "★ Recommended for this Equipment"}
              </span>
            )}
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
              {catLabel}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
              <Landmark className="w-3 h-3" />
              {scheme.portalName}
            </span>
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white pt-1">{title}</h3>
          <p className="text-sm text-slate-600 dark:text-slate-400">{summary}</p>
        </div>
      </div>

      {/* Benefit Highlight */}
      <div className="rounded-lg bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 px-4 py-2.5">
        <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
          {isMr ? "मिळणारा लाभ / अनुदान" : "Subsidy / Benefit"}
        </p>
        <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-200 mt-0.5">
          {benefit}
        </p>
      </div>

      {/* Required Documents */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-300">
          <FileCheck2 className="w-4 h-4 text-teal-600 dark:text-teal-400" />
          <span>{isMr ? "आवश्यक कागदपत्रे (Required Documents)" : "Required Documents"}</span>
        </div>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          {docs.map((doc) => (
            <li
              key={doc}
              className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/70 px-3 py-1.5 rounded-lg border border-slate-200/70 dark:border-slate-700/60"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-teal-500 shrink-0" />
              <span>{doc}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Official Portal + Nearby Setu / CSC */}
      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <a
            href={scheme.officialUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors"
          >
            <span>{isMr ? `${scheme.portalName} वर अर्ज पहा` : `Open ${scheme.portalName}`}</span>
            <ExternalLink className="w-4 h-4" />
          </a>
          <button
            type="button"
            onClick={handleDownloadProof}
            disabled={downloadingPdf}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-emerald-600 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 text-sm font-semibold transition-colors disabled:opacity-60"
          >
            <Download className="w-4 h-4" />
            <span>
              {downloadingPdf
                ? isMr ? "PDF तयार होत आहे..." : "Generating PDF..."
                : isMr ? "दूध उत्पन्न प्रमाणपत्र PDF" : "Milk Income Proof PDF"}
            </span>
          </button>
        </div>

        {/* Nearby Setu / CSC Vendors */}
        <div className="rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/70 p-3 space-y-2">
          <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
            {isMr
              ? "जवळचे सेतू / CSC केंद्र (अर्जासाठी मदत):"
              : "Nearby Setu / CSC Centers (Application Assistance):"}
          </p>
          {setuVendors.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {setuVendors.map((setu) => (
                <div
                  key={setu.id}
                  className="flex items-center justify-between gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {setu.name}
                    </p>
                    {setu.shopAddress && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 truncate">
                        <MapPin className="w-3 h-3 shrink-0" />
                        <span className="truncate">{setu.shopAddress}</span>
                      </p>
                    )}
                  </div>
                  <a
                    href={`tel:${setu.phone}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 text-xs font-semibold hover:bg-teal-100 shrink-0"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>{setu.phone}</span>
                  </a>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
              <span>
                {isMr
                  ? "तुमच्या गावातील आपले सरकार सेवा केंद्र / सेतू केंद्रावर वरील कागदपत्रांसह संपर्क साधा."
                  : "Visit your nearest Aaple Sarkar Seva Kendra / CSC center with the documents above."}
              </span>
              <a
                href="https://locator.csccloud.in"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-teal-700 dark:text-teal-400 font-semibold hover:underline"
              >
                <span>{isMr ? "CSC केंद्र शोधा" : "Find CSC Center"}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default SchemeSubsidyCard;
