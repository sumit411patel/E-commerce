/**
 * @file SearchableCitySelect.jsx
 * @description Searchable City Selection dropdown component.
 * Allows searching cities belonging to selected state, but strictly accepts ONLY values explicitly selected from the admin list.
 */

import React, { useState, useEffect, useRef } from "react";
import { FiSearch, FiCheck, FiChevronDown } from "react-icons/fi";

const SearchableCitySelect = ({ cities = [], value = "", onChange, disabled = false }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const dropdownRef = useRef(null);

  // Sync search display with selected value
  useEffect(() => {
    setSearch(value || "");
  }, [value]);

  // Filter cities by search term
  const filteredCities = cities.filter((c) =>
    c.toLowerCase().includes(search.toLowerCase().trim())
  );

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
        // If current search value is not in cities list, revert to last valid value or empty
        if (!cities.includes(search)) {
          setSearch(value || "");
        }
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [search, cities, value]);

  const handleSelect = (city) => {
    onChange(city);
    setSearch(city);
    setIsOpen(false);
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <div className="relative">
        <input
          type="text"
          placeholder={disabled ? "-- Select State First --" : "-- Search & Select City --"}
          value={search}
          disabled={disabled}
          onFocus={() => !disabled && setIsOpen(true)}
          onChange={(e) => {
            setSearch(e.target.value);
            setIsOpen(true);
          }}
          className={`form-input text-xs pr-8 ${disabled ? "bg-slate-100 cursor-not-allowed opacity-60" : "bg-white"}`}
          required
        />
        <FiChevronDown className="absolute right-2.5 top-3 text-slate-400 text-xs pointer-events-none" />
      </div>

      {isOpen && !disabled && (
        <div className="absolute left-0 right-0 mt-1 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 max-h-48 overflow-y-auto divide-y divide-slate-100 text-xs">
          {filteredCities.length === 0 ? (
            <div className="p-3 text-slate-400 text-center font-medium">
              No matching cities found in this state.
            </div>
          ) : (
            filteredCities.map((city) => (
              <div
                key={city}
                onClick={() => handleSelect(city)}
                className={`p-2.5 flex items-center justify-between cursor-pointer hover:bg-indigo-50 hover:text-indigo-600 transition-colors ${
                  value === city ? "font-bold text-indigo-600 bg-indigo-50/50" : "text-slate-700"
                }`}
              >
                <span>{city}</span>
                {value === city && <FiCheck className="text-indigo-600" />}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default SearchableCitySelect;
