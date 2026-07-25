/**
 * @file AdminLocationsPage.jsx
 * @description Admin Locations & State Shipping Charges Management.
 * Features tabs for:
 * 1. State Shipping Charges (view list of states, edit numeric shipping charges per state, save changes)
 * 2. States Management (Add/Edit state name & default shipping charge)
 * 3. Cities Management (Add/Edit cities linked to states)
 */

import React, { useEffect, useState } from "react";
import api from "../../services/api";
import { toast } from "react-hot-toast";
import {
  FiMapPin,
  FiPlus,
  FiTrash2,
  FiEdit,
  FiSearch,
  FiCheck,
  FiX,
  FiFilter,
  FiTruck,
  FiDollarSign,
  FiSave
} from "react-icons/fi";

const AdminLocationsPage = () => {
  const [activeTab, setActiveTab] = useState("shipping"); // "shipping", "states", or "cities"
  const [states, setStates] = useState([]);
  const [cities, setCities] = useState([]);
  const [loading, setLoading] = useState(true);

  // Search & Filter
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStateFilter, setSelectedStateFilter] = useState("all");

  // State Form
  const [stateName, setStateName] = useState("");
  const [stateShippingCharge, setStateShippingCharge] = useState("0");
  const [editingState, setEditingState] = useState(null);

  // City Form
  const [cityName, setCityName] = useState("");
  const [cityStateId, setCityStateId] = useState("");
  const [editingCity, setEditingCity] = useState(null);

  // Inline shipping charge edits state: { [stateId]: chargeNumberString }
  const [shippingChargeEdits, setShippingChargeEdits] = useState({});
  const [savingStateId, setSavingStateId] = useState(null);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchLocations = async () => {
    setLoading(true);
    try {
      const res = await api.get("/locations");
      const stList = res.data.data.states || [];
      const ctList = res.data.data.cities || [];
      setStates(stList);
      setCities(ctList);

      // Initialize inline edits
      const initialEdits = {};
      stList.forEach((st) => {
        initialEdits[st._id] = (st.shippingCharge !== undefined ? st.shippingCharge : 0).toString();
      });
      setShippingChargeEdits(initialEdits);

      if (stList.length > 0 && !cityStateId) {
        setCityStateId(stList[0]._id);
      }
    } catch {
      toast.error("Failed to load locations.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLocations();
  }, []);

  // ─── SHIPPING CHARGE HANDLERS ──────────────────────────────────────────────

  const handleChargeChange = (stateId, value) => {
    // Only accept digits / non-negative numbers
    const cleanVal = value.replace(/\D/g, "");
    setShippingChargeEdits((prev) => ({
      ...prev,
      [stateId]: cleanVal,
    }));
  };

  const handleSaveShippingCharge = async (st) => {
    const chargeVal = shippingChargeEdits[st._id];
    const parsed = Number(chargeVal);
    if (isNaN(parsed) || parsed < 0) {
      toast.error("Shipping charge must be a valid number.");
      return;
    }

    setSavingStateId(st._id);
    try {
      await api.put(`/locations/states/${st._id}`, {
        name: st.name,
        shippingCharge: parsed,
      });
      toast.success(`Shipping charge for "${st.name}" updated to ₹${parsed}!`);
      fetchLocations();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update shipping charge.");
    } finally {
      setSavingStateId(null);
    }
  };

  // ─── STATE HANDLERS ────────────────────────────────────────────────────────

  const handleStateSubmit = async (e) => {
    e.preventDefault();
    if (!stateName.trim()) {
      toast.error("State name is required.");
      return;
    }

    const chargeNum = Number(stateShippingCharge) || 0;

    setIsSubmitting(true);
    try {
      if (editingState) {
        await api.put(`/locations/states/${editingState._id}`, {
          name: stateName.trim(),
          shippingCharge: chargeNum,
        });
        toast.success("State updated successfully!");
      } else {
        await api.post("/locations/states", {
          name: stateName.trim(),
          shippingCharge: chargeNum,
        });
        toast.success("State created successfully!");
      }
      setStateName("");
      setStateShippingCharge("0");
      setEditingState(null);
      fetchLocations();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save state.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditState = (st) => {
    setEditingState(st);
    setStateName(st.name);
    setStateShippingCharge((st.shippingCharge || 0).toString());
    setActiveTab("states");
  };

  const handleDeleteState = async (id) => {
    if (!window.confirm("Are you sure? Deleting a state will also delete all cities under it.")) return;
    try {
      await api.delete(`/locations/states/${id}`);
      toast.success("State and its cities deleted.");
      fetchLocations();
    } catch {
      toast.error("Failed to delete state.");
    }
  };

  // ─── CITY HANDLERS ─────────────────────────────────────────────────────────

  const handleCitySubmit = async (e) => {
    e.preventDefault();
    if (!cityName.trim() || !cityStateId) {
      toast.error("City name and State reference are required.");
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingCity) {
        await api.put(`/locations/cities/${editingCity._id}`, {
          name: cityName.trim(),
          state: cityStateId,
        });
        toast.success("City updated successfully!");
      } else {
        await api.post("/locations/cities", {
          name: cityName.trim(),
          state: cityStateId,
        });
        toast.success("City created successfully!");
      }
      setCityName("");
      setEditingCity(null);
      fetchLocations();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save city.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditCity = (ct) => {
    setEditingCity(ct);
    setCityName(ct.name);
    setCityStateId(ct.state?._id || ct.state);
    setActiveTab("cities");
  };

  const handleDeleteCity = async (id) => {
    try {
      await api.delete(`/locations/cities/${id}`);
      toast.success("City deleted.");
      fetchLocations();
    } catch {
      toast.error("Failed to delete city.");
    }
  };

  // ─── FILTERS ───────────────────────────────────────────────────────────────

  const filteredStates = states.filter((st) =>
    st.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredCities = cities.filter((ct) => {
    const matchesSearch = ct.name.toLowerCase().includes(searchTerm.toLowerCase());
    const stateId = ct.state?._id || ct.state;
    const matchesState = selectedStateFilter === "all" || stateId === selectedStateFilter;
    return matchesSearch && matchesState;
  });

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-8 fade-in">
      
      {/* Header Banner */}
      <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-indigo-600 text-xs font-bold uppercase tracking-wider mb-1">
            <FiTruck /> Shipping & Location Control Panel
          </div>
          <h1 className="font-heading font-extrabold text-2xl text-slate-900">
            State Shipping Charges & Locations
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Set state-wise shipping charges and manage states & delivery cities
          </p>
        </div>

        {/* Tab Toggle Switcher */}
        <div className="flex bg-slate-100 p-1.5 rounded-2xl border border-slate-200">
          <button
            onClick={() => {
              setActiveTab("shipping");
              setSearchTerm("");
            }}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === "shipping"
                ? "bg-indigo-600 text-white shadow-md shadow-indigo-200"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <FiTruck /> State Shipping Charges ({states.length})
          </button>
          <button
            onClick={() => {
              setActiveTab("states");
              setSearchTerm("");
            }}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === "states"
                ? "bg-indigo-600 text-white shadow-md shadow-indigo-200"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <FiMapPin /> States ({states.length})
          </button>
          <button
            onClick={() => {
              setActiveTab("cities");
              setSearchTerm("");
            }}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === "cities"
                ? "bg-indigo-600 text-white shadow-md shadow-indigo-200"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Cities ({cities.length})
          </button>
        </div>
      </div>

      {/* Main Content View based on Active Tab */}
      {activeTab === "shipping" ? (
        /* ═══════════════════════════════════════════
           STATE SHIPPING CHARGES TAB
        ═══════════════════════════════════════════ */
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h2 className="font-heading font-extrabold text-lg text-slate-900 flex items-center gap-2">
                <FiTruck className="text-indigo-600" /> State Shipping Charge Settings
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Input shipping charges (in ₹) for each state. Charges will apply dynamically during customer checkout based on delivery state.
              </p>
            </div>

            <div className="relative max-w-xs w-full">
              <input
                type="text"
                placeholder="Search states..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500"
              />
              <FiSearch className="absolute left-3 top-2.5 text-slate-400 text-sm" />
            </div>
          </div>

          {loading ? (
            <div className="p-12 text-center">
              <div className="spinner mx-auto mb-3"></div>
              <p className="text-slate-500 font-medium text-xs">Loading state shipping charges...</p>
            </div>
          ) : filteredStates.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <FiMapPin className="text-4xl text-slate-300 mx-auto" />
              <p className="font-heading font-bold text-slate-800 text-sm">No States Found</p>
              <p className="text-slate-400 text-xs">Add states first in the "States" tab.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="py-3 px-4">State Name</th>
                    <th className="py-3 px-4 text-center">Associated Cities</th>
                    <th className="py-3 px-4">Shipping Charge (₹ - Numbers Only)</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStates.map((st) => {
                    const cityCount = cities.filter((c) => (c.state?._id || c.state) === st._id).length;
                    const editValue = shippingChargeEdits[st._id] !== undefined ? shippingChargeEdits[st._id] : (st.shippingCharge || 0).toString();
                    const isSaving = savingStateId === st._id;

                    return (
                      <tr key={st._id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4 font-bold text-slate-900 text-sm">
                          {st.name}
                        </td>
                        <td className="py-3.5 px-4 text-center">
                          <span className="bg-indigo-50 text-indigo-700 font-bold px-2.5 py-1 rounded-lg text-xs">
                            {cityCount} cities
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="relative max-w-[200px] flex items-center">
                            <span className="absolute left-3 text-slate-400 font-bold">₹</span>
                            <input
                              type="number"
                              min="0"
                              step="1"
                              placeholder="0"
                              value={editValue}
                              onKeyDown={(e) => {
                                if (e.key === "-" || e.key === "e" || e.key === "E" || e.key === "+") {
                                  e.preventDefault();
                                }
                              }}
                              onChange={(e) => handleChargeChange(st._id, e.target.value)}
                              className="w-full pl-7 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs font-bold text-slate-900 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all"
                            />
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            onClick={() => handleSaveShippingCharge(st)}
                            disabled={isSaving}
                            className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-md shadow-indigo-100 transition-all cursor-pointer disabled:opacity-50"
                          >
                            <FiSave className="text-sm" />
                            {isSaving ? "Saving..." : "Save Charge"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        /* ═══════════════════════════════════════════
           STATES / CITIES MANAGEMENT TAB (Grid)
        ═══════════════════════════════════════════ */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left Column: Form */}
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-5 h-fit">
            
            {activeTab === "states" ? (
              <>
                <h3 className="font-heading font-extrabold text-lg text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
                  <FiPlus className="text-indigo-600" /> {editingState ? "Edit State" : "Add New State"}
                </h3>

                <form onSubmit={handleStateSubmit} className="space-y-4 text-xs">
                  <div>
                    <label className="form-label">State Name *</label>
                    <input
                      type="text"
                      placeholder="e.g. Gujarat, Maharashtra, Karnataka"
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      className="form-input text-xs"
                      required
                    />
                  </div>

                  <div>
                    <label className="form-label">Shipping Charge (₹ - Numbers Only) *</label>
                    <div className="relative">
                      <span className="absolute left-3 top-2.5 text-slate-400 font-bold">₹</span>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        placeholder="e.g. 50"
                        value={stateShippingCharge}
                        onKeyDown={(e) => {
                          if (e.key === "-" || e.key === "e" || e.key === "E" || e.key === "+") {
                            e.preventDefault();
                          }
                        }}
                        onChange={(e) => setStateShippingCharge(e.target.value.replace(/\D/g, ""))}
                        className="form-input text-xs pl-7"
                        required
                      />
                    </div>
                  </div>

                  <div className="flex gap-2">
                    {editingState && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingState(null);
                          setStateName("");
                          setStateShippingCharge("0");
                        }}
                        className="px-3 py-2 text-slate-500 bg-slate-100 hover:bg-slate-200 rounded-xl font-semibold"
                      >
                        Cancel
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-lg shadow-indigo-200 transition-all cursor-pointer disabled:opacity-50"
                    >
                      {isSubmitting ? "Saving..." : editingState ? "Update State" : "+ Save State"}
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <>
                <h3 className="font-heading font-extrabold text-lg text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
                  <FiPlus className="text-indigo-600" /> {editingCity ? "Edit City" : "Add New City"}
                </h3>

                <form onSubmit={handleCitySubmit} className="space-y-4 text-xs">
                  <div>
                    <label className="form-label">Belongs to State *</label>
                    {states.length > 0 ? (
                      <select
                        value={cityStateId}
                        onChange={(e) => setCityStateId(e.target.value)}
                        className="form-input text-xs"
                        required
                      >
                        {states.map((st) => (
                          <option key={st._id} value={st._id}>
                            {st.name}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <p className="text-rose-500 font-semibold text-xs">
                        Please add a State first in the States tab.
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="form-label">City Name *</label>
                    <input
                      type="text"
                      placeholder="e.g. Ahmedabad, Surat, Pune, Bengaluru"
                      value={cityName}
                      onChange={(e) => setCityName(e.target.value)}
                      className="form-input text-xs"
                      required
                    />
                  </div>

                  <div className="flex gap-2">
                    {editingCity && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCity(null);
                          setCityName("");
                        }}
                        className="px-3 py-2 text-slate-500 bg-slate-100 hover:bg-slate-200 rounded-xl font-semibold"
                      >
                        Cancel
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={isSubmitting || states.length === 0}
                      className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl shadow-lg shadow-indigo-200 transition-all cursor-pointer disabled:opacity-50"
                    >
                      {isSubmitting ? "Saving..." : editingCity ? "Update City" : "+ Save City"}
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>

          {/* Right Column: List & Filter Table */}
          <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden space-y-4 p-6">
            
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="relative flex-1 max-w-sm">
                <input
                  type="text"
                  placeholder={activeTab === "states" ? "Search states..." : "Search cities..."}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-indigo-500"
                />
                <FiSearch className="absolute left-3.5 top-2.5 text-slate-400 text-sm" />
              </div>

              {activeTab === "cities" && (
                <div className="flex items-center gap-2">
                  <FiFilter className="text-slate-400" />
                  <select
                    value={selectedStateFilter}
                    onChange={(e) => setSelectedStateFilter(e.target.value)}
                    className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700 focus:outline-none"
                  >
                    <option value="all">All States ({states.length})</option>
                    {states.map((st) => (
                      <option key={st._id} value={st._id}>
                        {st.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {loading ? (
              <div className="p-12 text-center">
                <div className="spinner mx-auto mb-3"></div>
                <p className="text-slate-500 font-medium text-xs">Loading locations...</p>
              </div>
            ) : activeTab === "states" ? (
              /* STATES TABLE */
              filteredStates.length === 0 ? (
                <div className="p-12 text-center space-y-2">
                  <FiMapPin className="text-4xl text-slate-300 mx-auto" />
                  <p className="font-heading font-bold text-slate-800 text-sm">No States Found</p>
                  <p className="text-slate-400 text-xs">Add your first State using the form.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        <th className="py-3 px-4">State Name</th>
                        <th className="py-3 px-4 text-center">Cities Count</th>
                        <th className="py-3 px-4">Shipping Charge</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredStates.map((st) => {
                        const count = cities.filter((c) => (c.state?._id || c.state) === st._id).length;
                        return (
                          <tr key={st._id} className="hover:bg-slate-50/80 transition-colors">
                            <td className="py-3 px-4 font-bold text-slate-900">
                              {st.name}
                            </td>
                            <td className="py-3 px-4 text-center font-bold text-indigo-600">
                              {count} cities
                            </td>
                            <td className="py-3 px-4 font-extrabold text-slate-900 font-mono">
                              ₹{(st.shippingCharge || 0).toLocaleString("en-IN")}
                            </td>
                            <td className="py-3 px-4 text-right space-x-1">
                              <button
                                onClick={() => handleEditState(st)}
                                className="p-1.5 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                                title="Edit State & Shipping Charge"
                              >
                                <FiEdit className="text-sm" />
                              </button>
                              <button
                                onClick={() => handleDeleteState(st._id)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                title="Delete State"
                              >
                                <FiTrash2 className="text-sm" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )
            ) : (
              /* CITIES TABLE */
              filteredCities.length === 0 ? (
                <div className="p-12 text-center space-y-2">
                  <FiMapPin className="text-4xl text-slate-300 mx-auto" />
                  <p className="font-heading font-bold text-slate-800 text-sm">No Cities Found</p>
                  <p className="text-slate-400 text-xs">Add your first City using the form.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        <th className="py-3 px-4">City Name</th>
                        <th className="py-3 px-4">State</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredCities.map((ct) => (
                        <tr key={ct._id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4 font-bold text-slate-900">
                            {ct.name}
                          </td>
                          <td className="py-3 px-4 text-indigo-700 font-semibold">
                            {ct.state?.name || "General"}
                          </td>
                          <td className="py-3 px-4 text-right space-x-1">
                            <button
                              onClick={() => handleEditCity(ct)}
                              className="p-1.5 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                              title="Edit City"
                            >
                              <FiEdit className="text-sm" />
                            </button>
                            <button
                              onClick={() => handleDeleteCity(ct._id)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                              title="Delete State"
                            >
                              <FiTrash2 className="text-sm" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminLocationsPage;
