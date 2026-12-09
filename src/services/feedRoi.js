import client from "./http/client";

export const getFarmerFeedRoi = async (months = 6) => {
  const res = await client.get("/farmer/feed-roi", { params: { months } });
  return res.data;
};
