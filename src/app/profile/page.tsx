"use client";

import { useState } from "react";
import Link from "next/link";
import { User, MapPin, Plus, ShieldCheck, Bike, Award, Bell, LogOut, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { useCartStore } from "@/lib/store/cart-store";

export default function ProfilePage() {
  const profile = useCartStore((s) => s.profile);
  const updateProfile = useCartStore((s) => s.updateProfile);
  const addSavedAddress = useCartStore((s) => s.addSavedAddress);

  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone);
  const [otpStep, setOtpStep] = useState(false);
  const [otp, setOtp] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [newHouse, setNewHouse] = useState("");
  const [newArea, setNewArea] = useState("");

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({ name, phone });
    toast.success("Profile updated!");
  };

  const handleAddAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel || !newHouse || !newArea) return;
    addSavedAddress({
      label: newLabel,
      recipientName: profile.name,
      phone: profile.phone,
      houseNo: newHouse,
      street: "Main Cross Road",
      area: newArea,
      pincode: "560038",
    });
    setNewLabel("");
    setNewHouse("");
    setNewArea("");
    toast.success("Saved new address!");
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 pb-28 space-y-8">
      {/* Header Card */}
      <div className="rounded-[2.2rem] bg-charcoal text-cream p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-3xl bg-mango text-charcoal flex items-center justify-center font-display font-black text-3xl">
            {profile.name.slice(0, 1).toUpperCase()}
          </div>
          <div>
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl">{profile.name}</h1>
            <p className="text-sm text-cream/70">{profile.phone} • {profile.email}</p>
            <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-leaf/25 text-[#7AE7C4] px-2.5 py-0.5 text-[11px] font-bold">
              <CheckCircle2 className="w-3 h-3" /> {profile.loggedIn ? "Signed In (Demo)" : "Guest Mode"}
            </span>
          </div>
        </div>
        <div className="rounded-3xl bg-white/10 border border-white/15 px-5 py-3 text-center">
          <p className="text-[10px] font-bold uppercase tracking-widest text-mango inline-flex items-center gap-1">
            <Award className="w-3.5 h-3.5" /> ZESTO Rewards
          </p>
          <p className="font-display font-black text-3xl mt-1">{profile.loyaltyPoints} pts</p>
        </div>
      </div>

      {/* Quick Portal Switcher */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Link href="/admin" className="rounded-3xl bg-chilli text-white p-5 flex items-center justify-between shadow-warm hover:brightness-95 transition">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider opacity-85">Live Demo Switch</p>
            <p className="font-display font-extrabold text-xl mt-0.5">Open Admin Dashboard</p>
          </div>
          <ShieldCheck className="w-9 h-9" />
        </Link>
        <Link href="/delivery" className="rounded-3xl bg-leaf text-white p-5 flex items-center justify-between shadow-warm hover:brightness-95 transition">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider opacity-85">Live Demo Switch</p>
            <p className="font-display font-extrabold text-xl mt-0.5">Open Delivery Partner App</p>
          </div>
          <Bike className="w-9 h-9" />
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Profile Form */}
        <form onSubmit={handleSave} className="rounded-3xl bg-white border border-line p-6 space-y-4">
          <h2 className="font-display font-bold text-xl text-charcoal flex items-center gap-2">
            <User className="w-5 h-5 text-chilli" /> Account Details
          </h2>
          <input value={name} onChange={(e) => setName(e.target.value)} className="w-full h-11 rounded-2xl bg-cream border border-line px-4 text-sm font-medium" placeholder="Full Name" />
          <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full h-11 rounded-2xl bg-cream border border-line px-4 text-sm font-medium" placeholder="Phone Number" />
          <button type="submit" className="h-11 px-6 rounded-full bg-charcoal text-mango text-xs font-extrabold cursor-pointer">
            Save Profile
          </button>

          <div className="pt-4 border-t border-line space-y-3">
            <p className="text-xs font-bold text-slate-warm uppercase tracking-wider flex items-center gap-1.5">
              <Bell className="w-3.5 h-3.5" /> Preferences
            </p>
            <label className="flex items-center justify-between text-sm font-semibold cursor-pointer">
              <span>Live Order Updates</span>
              <input type="checkbox" checked={profile.notifOrderUpdates} onChange={(e) => updateProfile({ notifOrderUpdates: e.target.checked })} className="accent-[#087F5B] w-4 h-4" />
            </label>
            <label className="flex items-center justify-between text-sm font-semibold cursor-pointer">
              <span>Exclusive Offer Alerts</span>
              <input type="checkbox" checked={profile.notifOffers} onChange={(e) => updateProfile({ notifOffers: e.target.checked })} className="accent-[#087F5B] w-4 h-4" />
            </label>
          </div>

          <div className="pt-3 border-t border-line flex items-center gap-2">
            {!otpStep ? (
              <button
                type="button"
                onClick={() => {
                  setOtpStep(true);
                  toast("Sandbox OTP sent: 1234");
                }}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-leaf-dark hover:underline cursor-pointer"
              >
                Test Phone OTP Sign-In
              </button>
            ) : (
              <div className="flex items-center gap-2 w-full">
                <input value={otp} onChange={(e) => setOtp(e.target.value)} placeholder="Enter 1234" className="h-9 flex-1 rounded-full bg-sand px-3 text-xs font-bold" />
                <button
                  type="button"
                  onClick={() => {
                    if (otp === "1234") {
                      updateProfile({ loggedIn: true });
                      setOtpStep(false);
                      toast.success("Phone OTP verified (Sandbox)!");
                    } else {
                      toast.error("Use sandbox OTP: 1234");
                    }
                  }}
                  className="h-9 px-4 rounded-full bg-leaf text-white text-xs font-bold cursor-pointer"
                >
                  Verify
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                updateProfile({ loggedIn: false });
                toast("Signed out of demo session");
              }}
              className="ml-auto inline-flex items-center gap-1 text-xs font-bold text-chilli cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" /> Sign Out
            </button>
          </div>
        </form>

        {/* Saved Addresses */}
        <div className="rounded-3xl bg-white border border-line p-6 space-y-4">
          <h2 className="font-display font-bold text-xl text-charcoal flex items-center gap-2">
            <MapPin className="w-5 h-5 text-leaf" /> Saved Addresses
          </h2>
          <div className="space-y-2.5">
            {profile.savedAddresses.map((a, idx) => (
              <div key={idx} className="rounded-2xl bg-cream border border-line p-3.5 text-sm">
                <p className="font-display font-bold text-charcoal">{a.label}</p>
                <p className="text-xs text-slate-warm mt-0.5">{a.houseNo}, {a.street}, {a.area} – {a.pincode}</p>
              </div>
            ))}
          </div>
          <form onSubmit={handleAddAddress} className="pt-3 border-t border-line space-y-2.5">
            <p className="text-xs font-bold text-slate-warm uppercase tracking-wider">Add New Address</p>
            <div className="grid grid-cols-2 gap-2">
              <input value={newLabel} onChange={(e) => setNewLabel(e.target.value)} placeholder="Label (e.g. Gym)" className="h-10 rounded-xl bg-cream border border-line px-3 text-xs" />
              <input value={newArea} onChange={(e) => setNewArea(e.target.value)} placeholder="Area" className="h-10 rounded-xl bg-cream border border-line px-3 text-xs" />
            </div>
            <input value={newHouse} onChange={(e) => setNewHouse(e.target.value)} placeholder="Flat / House No." className="w-full h-10 rounded-xl bg-cream border border-line px-3 text-xs" />
            <button type="submit" className="inline-flex items-center gap-1 rounded-full bg-leaf text-white px-4 h-9 text-xs font-bold cursor-pointer">
              <Plus className="w-3.5 h-3.5" /> Save Address
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
