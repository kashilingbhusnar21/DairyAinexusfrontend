import client from "./http/client";

export const getFarmerSchemes = async (categories = []) => {
  const params = {};
  if (categories.length > 0) {
    params.category = categories.join(",");
  }
  const res = await client.get("/farmer/schemes", { params });
  return res.data;
};
