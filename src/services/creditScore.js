import client from "./http/client";

export const getFarmerCreditScore = async () => {
  const res = await client.get("/farmer/credit-score");
  return res.data;
};

export const downloadIncomeProofPdf = async () => {
  const res = await client.get("/farmer/credit-score/pdf", {
    responseType: "blob",
  });
  const blob = new Blob([res.data], { type: "application/pdf" });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "DAIRY360-Milk-Income-Proof.pdf";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};
