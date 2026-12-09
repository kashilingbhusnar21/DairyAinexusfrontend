import client from "./http/client";

export const getEmployees = async ({ active, q } = {}) => {
  const params = {};
  if (active !== undefined && active !== null) params.active = active;
  if (q) params.q = q;
  const res = await client.get("/admin/employees", { params });
  return res.data;
};

export const createEmployee = async (data) => {
  const res = await client.post("/admin/employees", data);
  return res.data;
};

export const updateEmployee = async (id, data) => {
  const res = await client.put(`/admin/employees/${id}`, data);
  return res.data;
};

export const deleteEmployee = async (id) => {
  await client.delete(`/admin/employees/${id}`);
};

export const activateEmployee = async (id) => {
  const res = await client.patch(`/admin/employees/${id}/activate`);
  return res.data;
};

export const deactivateEmployee = async (id) => {
  const res = await client.patch(`/admin/employees/${id}/deactivate`);
  return res.data;
};

export const recordEmployeeSalaryPayment = async (id, amount) => {
  const res = await client.post(`/admin/employees/${id}/pay`, { amount });
  return res.data;
};

export const resetEmployeeMonthlyPayments = async (carryForward = true) => {
  const res = await client.post("/admin/employees/reset-month", null, {
    params: { carryForward },
  });
  return res.data;
};
