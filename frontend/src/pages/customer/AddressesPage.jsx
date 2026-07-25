/**
 * @file AddressesPage.jsx
 * @description Customer Address Book Page — manage delivery addresses.
 * Enforces: Max 3 addresses, 10-digit phone, 6-digit pincode, min 30-char address, and Searchable City Select from Admin-approved Cities.
 */

import React, { useEffect, useState } from "react";
import addressService from "../../services/addressService";
import api from "../../services/api";
import SearchableCitySelect from "../../components/common/SearchableCitySelect";
import { toast } from "react-hot-toast";
import { FiMapPin, FiPlus, FiEdit, FiTrash2, FiCheck, FiX, FiPhone, FiUser, FiAlertCircle } from "react-icons/fi";

const AddressesPage = () => {
  const [addresses, setAddresses] = useState([]);
  const [locations, setLocations] = useState({});
  const [statesList, setStatesList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState(null);

  // Form state
  const [label, setLabel] = useState("Home");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [addressLine1, setAddressLine1] = useState("");
  const [addressLine2, setAddressLine2] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [pincode, setPincode] = useState("");
  const [country, setCountry] = useState("India");
  const [isDefault, setIsDefault] = useState(false);

  const loadAddressesAndLocations = async () => {
    setLoading(true);
    try {
      const [addrRes, locRes] = await Promise.all([
        addressService.getAddresses(),
        api.get("/locations"),
      ]);
      setAddresses(addrRes.data.addresses);
      const grouped = locRes.data.data.grouped || {};
      setLocations(grouped);
      setStatesList(Object.keys(grouped));
    } catch {
      toast.error("Failed to load address book.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAddressesAndLocations();
  }, []);

  const handleStateChange = (selectedState) => {
    setState(selectedState);
    const availableCities = locations[selectedState] || [];
    setCity(availableCities.length > 0 ? availableCities[0] : "");
  };

  const handleOpenModal = (addr = null) => {
    if (!addr && addresses.length >= 3) {
      toast.error("You can add a maximum of 3 addresses.");
      return;
    }

    if (addr) {
      setEditingAddress(addr);
      setLabel(addr.label || "Home");
      setFullName(addr.fullName);
      setPhone(addr.phone);
      setAddressLine1(addr.addressLine1);
      setAddressLine2(addr.addressLine2 || "");
      const st = addr.state || (statesList[0] || "");
      setState(st);
      setCity(addr.city || "");
      setPincode(addr.pincode);
      setCountry(addr.country || "India");
      setIsDefault(addr.isDefault || false);
    } else {
      setEditingAddress(null);
      setLabel("Home");
      setFullName("");
      setPhone("");
      setAddressLine1("");
      setAddressLine2("");
      const defaultState = statesList[0] || "";
      const defaultCity = (locations[defaultState] || [])[0] || "";
      setState(defaultState);
      setCity(defaultCity);
      setPincode("");
      setCountry("India");
      setIsDefault(false);
    }
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const currentCities = locations[state] || [];
    if (!currentCities.includes(city)) {
      toast.error(`Please select a valid city from the list for ${state}.`);
      return;
    }

    if (!/^[0-9]{10}$/.test(phone)) {
      toast.error("Phone number must be exactly 10 digits.");
      return;
    }

    if (addressLine1.trim().length < 30) {
      toast.error("Address Line 1 must be at least 30 characters long.");
      return;
    }

    if (!/^[0-9]{6}$/.test(pincode)) {
      toast.error("Pincode must be exactly 6 digits.");
      return;
    }

    const payload = {
      label,
      fullName: fullName.trim(),
      phone: phone.trim(),
      addressLine1: addressLine1.trim(),
      addressLine2: addressLine2.trim(),
      city,
      state,
      pincode: pincode.trim(),
      country,
      isDefault,
    };

    try {
      if (editingAddress) {
        await addressService.updateAddress(editingAddress._id, payload);
        toast.success("Address updated!");
      } else {
        await addressService.addAddress(payload);
        toast.success("Address added!");
      }
      setModalOpen(false);
      loadAddressesAndLocations();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save address.");
    }
  };

  const handleSetDefault = async (id) => {
    try {
      await addressService.setDefaultAddress(id);
      toast.success("Set as default address!");
      loadAddressesAndLocations();
    } catch {
      toast.error("Failed to set default.");
    }
  };

  const handleDelete = async (id) => {
    try {
      await addressService.deleteAddress(id);
      toast.success("Address deleted.");
      loadAddressesAndLocations();
    } catch {
      toast.error("Failed to delete address.");
    }
  };

  const citiesList = locations[state] || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 fade-in space-y-6">
      
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-indigo-600 text-xs font-bold uppercase tracking-wider mb-1">
            <FiMapPin /> Delivery Address Book
          </div>
          <h1 className="font-heading font-extrabold text-2xl text-slate-900">
            My Shipping Addresses ({addresses.length}/3)
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage up to 3 verified delivery addresses for fast checkout
          </p>
        </div>

        <button
          onClick={() => handleOpenModal()}
          disabled={addresses.length >= 3}
          className={`flex items-center justify-center gap-2 px-5 py-2.5 font-semibold text-xs rounded-2xl transition-all ${
            addresses.length >= 3
              ? "bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200"
              : "bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-200 cursor-pointer"
          }`}
        >
          <FiPlus className="text-base" /> {addresses.length >= 3 ? "Max 3 Addresses Reached" : "Add New Address"}
        </button>
      </div>

      {/* Address Cards Grid */}
      {loading ? (
        <div className="p-16 text-center bg-white rounded-3xl border border-slate-100">
          <div className="spinner mx-auto mb-3"></div>
          <p className="text-slate-500 font-medium text-sm">Loading addresses...</p>
        </div>
      ) : addresses.length === 0 ? (
        <div className="p-16 text-center bg-white rounded-3xl border border-slate-100 space-y-3">
          <FiMapPin className="text-4xl text-slate-300 mx-auto" />
          <h3 className="font-heading font-extrabold text-lg text-slate-800">No Saved Addresses</h3>
          <p className="text-xs text-slate-500">Add a delivery address to speed up checkout.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {addresses.map((addr) => (
            <div
              key={addr._id}
              className={`bg-white rounded-3xl p-6 border transition-all relative flex flex-col justify-between space-y-4 ${
                addr.isDefault
                  ? "border-indigo-600 shadow-md ring-2 ring-indigo-100"
                  : "border-slate-100 shadow-sm hover:border-slate-200"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="px-3 py-1 bg-slate-100 text-slate-700 font-extrabold text-xs rounded-full uppercase tracking-wider">
                    {addr.label}
                  </span>
                  {addr.isDefault ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-100">
                      <FiCheck /> Default
                    </span>
                  ) : (
                    <button
                      onClick={() => handleSetDefault(addr._id)}
                      className="text-xs font-semibold text-slate-400 hover:text-indigo-600 cursor-pointer"
                    >
                      Set as Default
                    </button>
                  )}
                </div>

                <h3 className="font-heading font-bold text-slate-900 text-base flex items-center gap-2">
                  <FiUser className="text-indigo-600" /> {addr.fullName}
                </h3>
                <p className="text-xs text-slate-500 font-medium flex items-center gap-2 mt-1">
                  <FiPhone className="text-slate-400" /> {addr.phone}
                </p>

                <div className="text-xs text-slate-600 mt-3 space-y-0.5 leading-relaxed">
                  <p>{addr.addressLine1}</p>
                  {addr.addressLine2 && <p>{addr.addressLine2}</p>}
                  <p>{addr.city}, {addr.state} - <span className="font-mono font-bold text-slate-800">{addr.pincode}</span></p>
                  <p className="font-semibold text-slate-700">{addr.country}</p>
                </div>
              </div>

              {/* Actions */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  onClick={() => handleOpenModal(addr)}
                  className="p-2 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-colors cursor-pointer"
                  title="Edit Address"
                >
                  <FiEdit />
                </button>
                <button
                  onClick={() => handleDelete(addr._id)}
                  className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                  title="Delete Address"
                >
                  <FiTrash2 />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm fade-in">
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6 space-y-5 border border-slate-100">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-heading font-extrabold text-xl text-slate-900">
                {editingAddress ? "Edit Delivery Address" : "Add Delivery Address"}
              </h3>
              <button onClick={() => setModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer">
                <FiX className="text-xl" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="form-label">Address Label</label>
                  <select value={label} onChange={(e) => setLabel(e.target.value)} className="form-input text-xs">
                    <option value="Home">Home</option>
                    <option value="Work">Work</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="form-label">Full Name *</label>
                  <input type="text" placeholder="John Doe" value={fullName} onChange={(e) => setFullName(e.target.value)} className="form-input text-xs" required />
                </div>
              </div>

              <div>
                <label className="form-label">Phone Number (10 Digits Only) *</label>
                <input
                  type="text"
                  placeholder="9876543210"
                  maxLength="10"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                  className="form-input text-xs"
                  required
                />
              </div>

              <div>
                <label className="form-label">Address Line 1 (Min 30 Chars) *</label>
                <input
                  type="text"
                  placeholder="Flat 102, Sunrise Towers, MG Road, Landmark Near City Station"
                  minLength="30"
                  value={addressLine1}
                  onChange={(e) => setAddressLine1(e.target.value)}
                  className="form-input text-xs"
                  required
                />
                <span className="text-[10px] text-slate-400 mt-1 block">Min 30 characters ({addressLine1.length}/30)</span>
              </div>

              <div>
                <label className="form-label">Address Line 2 (Optional)</label>
                <input type="text" placeholder="Landmark, Area Details" value={addressLine2} onChange={(e) => setAddressLine2(e.target.value)} className="form-input text-xs" />
              </div>

              {/* 1st Select State -> 2nd Search & Select City */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="form-label">Select State *</label>
                  {statesList.length > 0 ? (
                    <select
                      value={state}
                      onChange={(e) => handleStateChange(e.target.value)}
                      className="form-input text-xs"
                      required
                    >
                      {statesList.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <p className="text-[10px] text-rose-500 font-bold">No states added by admin.</p>
                  )}
                </div>

                <div className="col-span-2">
                  <label className="form-label">Search & Select City *</label>
                  <SearchableCitySelect
                    cities={citiesList}
                    value={city}
                    onChange={setCity}
                    disabled={!state || citiesList.length === 0}
                  />
                </div>
              </div>

              <div>
                <label className="form-label">Pincode (6 Digits) *</label>
                <input
                  type="text"
                  placeholder="400001"
                  maxLength="6"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
                  className="form-input text-xs"
                  required
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input type="checkbox" id="isDefault" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} className="rounded text-indigo-600 cursor-pointer" />
                <label htmlFor="isDefault" className="font-semibold text-slate-800 cursor-pointer text-xs">Set as default shipping address</label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-semibold cursor-pointer">Cancel</button>
                <button type="submit" className="px-5 py-2 bg-indigo-600 text-white rounded-xl font-semibold shadow-md shadow-indigo-200 cursor-pointer">Save Address</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AddressesPage;
