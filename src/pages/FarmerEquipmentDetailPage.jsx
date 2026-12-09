import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import ErrorState from "../components/ui/ErrorState";
import PageLoader from "../components/ui/PageLoader";
import SchemeSubsidyCard from "../components/schemes/SchemeSubsidyCard";
import { getEquipmentById, getVendors } from "../services/vendors";
import { getFarmerSchemes } from "../services/schemes";
import { useLanguage } from "../context/LanguageContext";
import { getErrorMessage } from "../utils/errorMessage";
import { getImageUrl } from "../utils/imageUrl";

function FarmerEquipmentDetailPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [equipment, setEquipment] = useState(null);
  const [schemes, setSchemes] = useState([]);
  const [setuVendors, setSetuVendors] = useState([]);
  const { lang, toggleLang, t } = useLanguage();

  const loadEquipment = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const [data, schemeList, vendorList] = await Promise.all([
        getEquipmentById(id),
        getFarmerSchemes().catch(() => []),
        getVendors().catch(() => []),
      ]);
      setEquipment(data);

      const searchText = `${data?.name || ""} ${data?.description || ""}`.toLowerCase();
      const matched = [];
      const fallback = [];

      (schemeList || []).forEach((s) => {
        const kwList = (s.keywords || "")
          .split(",")
          .map((k) => k.trim().toLowerCase())
          .filter(Boolean);
        const isMatch = kwList.some((kw) => searchText.includes(kw));
        if (isMatch) {
          matched.push({ ...s, _recommended: true });
        } else if (s.category === "EQUIPMENT" || s.category === "LOAN") {
          fallback.push({ ...s, _recommended: false });
        }
      });

      setSchemes(matched.length > 0 ? [...matched, ...fallback] : fallback);
      setSetuVendors(
        (vendorList || []).filter((v) => v.active && v.vendorType === "SETU_CSC")
      );
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load equipment details"));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadEquipment();
  }, [loadEquipment]);

  const handleCall = (phone) => {
    window.location.href = `tel:${phone}`;
  };

  if (loading) {
    return <PageLoader label="Loading equipment details…" />;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <button
          onClick={() => navigate(-1)}
          className="text-sm text-slate-600 hover:text-slate-800 mb-2 flex items-center gap-1"
        >
          {t("back")}
        </button>
        <h2 className="text-2xl font-bold text-slate-800">{t("equipmentDetails")}</h2>
      </div>

      <ErrorState
        message={error}
        onRetry={() => {
          setLoading(true);
          setError("");
          loadEquipment();
        }}
      />

      {error ? null : equipment ? (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {equipment.imageUrl ? (
            <div className="aspect-video bg-slate-100 flex items-center justify-center overflow-hidden">
              <img
                src={getImageUrl(equipment.imageUrl)}
                alt={equipment.name}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                }}
              />
            </div>
          ) : (
            <div className="aspect-video bg-slate-50 flex flex-col items-center justify-center text-slate-400 border-b border-slate-200">
              <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span className="text-sm mt-2">No Image Provided</span>
            </div>
          )}

          <div className="p-6 space-y-6">
            <div>
              <h3 className="text-3xl font-bold text-slate-900">{equipment.name}</h3>
              {equipment.companyName && (
                <p className="text-lg text-slate-600 mt-1">{equipment.companyName}</p>
              )}
              <p className="text-2xl font-bold text-emerald-600 mt-2">
                ₹{equipment.price?.toLocaleString()}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-slate-50 rounded-lg p-4">
                <p className="text-sm text-slate-500 mb-1">{t("vendor")}</p>
                <p className="font-semibold text-slate-900">{equipment.vendorName}</p>
              </div>
              <div className="bg-slate-50 rounded-lg p-4">
                <p className="text-sm text-slate-500 mb-1">{t("phoneNumber")}</p>
                <a
                  href={`tel:${equipment.vendorPhone}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleCall(equipment.vendorPhone);
                  }}
                  className="font-semibold text-emerald-600 hover:text-emerald-700"
                >
                  {equipment.vendorPhone}
                </a>
              </div>
              {equipment.vendorShopAddress && (
                <div className="bg-slate-50 rounded-lg p-4 md:col-span-2">
                  <p className="text-sm text-slate-500 mb-1">{t("shopAddress")}</p>
                  <p className="font-semibold text-slate-900">{equipment.vendorShopAddress}</p>
                </div>
              )}
            </div>

            {equipment.description && (
              <div>
                <h4 className="font-semibold text-slate-900 mb-2">{t("description")}</h4>
                <p className="text-slate-600 whitespace-pre-wrap">{equipment.description}</p>
              </div>
            )}

            <div className="flex gap-3 pt-4 border-t border-slate-200">
              <a
                href={`tel:${equipment.vendorPhone}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleCall(equipment.vendorPhone);
                }}
                className="flex-1 bg-emerald-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-emerald-700 text-center flex items-center justify-center gap-2"
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                  />
                </svg>
                {t("callVendor")}
              </a>
              {equipment.vendorShopAddress && (
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(equipment.vendorShopAddress)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 text-center flex items-center justify-center gap-2"
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                    />
                  </svg>
                  {t("viewOnMap")}
                </a>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {!error && equipment && schemes.length > 0 && (
        <div className="space-y-4 pt-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                {lang === "mr"
                  ? "सरकारी अनुदान व कर्ज योजना (Govt Subsidy & Loan)"
                  : "Available Govt Subsidies & Loans"}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {lang === "mr"
                  ? "या यंत्रासाठी खालील शासकीय योजनांचा लाभ घेता येऊ शकतो."
                  : "You may apply for these schemes via official portals or nearby Setu centers."}
              </p>
            </div>
            <button
              type="button"
              onClick={toggleLang}
              className="px-3 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-800 text-xs font-semibold hover:bg-emerald-100"
            >
              {lang === "mr" ? "English" : "मराठी"}
            </button>
          </div>
          <div className="space-y-4">
            {schemes.map((scheme) => (
              <SchemeSubsidyCard
                key={scheme.id}
                scheme={scheme}
                lang={lang}
                setuVendors={setuVendors}
                recommended={Boolean(scheme._recommended)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default FarmerEquipmentDetailPage;
