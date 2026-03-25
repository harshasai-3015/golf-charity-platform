"use client"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"
import { useRouter } from "next/navigation"

export default function Dashboard() {
  const router = useRouter()

  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [charity, setCharity] = useState<any>(null)

  const [scores, setScores] = useState<any[]>([])
  const [totalDonation, setTotalDonation] = useState(0)
  const [winner, setWinner] = useState<any>(null)

  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    const { data: userData } = await supabase.auth.getUser()

    if (!userData.user) {
      router.push("/login")
      return
    }

    setUser(userData.user)

    // PROFILE
    const { data: profileData } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userData.user.id)
      .single()

    setProfile(profileData)

    // CHARITY
    if (profileData?.charity_id) {
      const { data: charityData } = await supabase
        .from("charities")
        .select("*")
        .eq("id", profileData.charity_id)
        .single()

      setCharity(charityData)
    }

    // SCORES
    const { data: scoreData } = await supabase
      .from("scores")
      .select("*")
      .eq("user_id", userData.user.id)
      .order("created_at", { ascending: false })
      .limit(5)

    setScores(scoreData || [])

    // TOTAL DONATION
    const { data: donationData } = await supabase
      .from("donations")
      .select("amount")
      .eq("user_id", userData.user.id)

    const total =
      donationData?.reduce((sum, d) => sum + (d.amount || 0), 0) || 0

    setTotalDonation(total)

    // WINNER
    const { data: drawData } = await supabase
      .from("draws")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(1)
      .single()

    if (drawData) {
      const { data: winnerProfile } = await supabase
        .from("profiles")
        .select("name")
        .eq("id", drawData.winner_id)
        .single()

      setWinner({
        ...drawData,
        email: winnerProfile?.name || "Unknown"
      })
    }

    setLoading(false)
  }

  // ADMIN CHECK
  const isAdmin = profile?.role === "admin"

  // DRAW
  const runDraw = async () => {
    if (!isAdmin) {
      alert("Only admin can run draw")
      return
    }

    const currentMonth = new Date().toISOString().slice(0, 7)

    const { data: existing } = await supabase
      .from("draws")
      .select("*")
      .eq("month", currentMonth)
      .single()

    if (existing) {
      alert("Draw already done this month")
      return
    }

    const { data: users } = await supabase
      .from("scores")
      .select("user_id")

    const uniqueUsers = [...new Set(users?.map(u => u.user_id))]

    const winnerUser =
      uniqueUsers[Math.floor(Math.random() * uniqueUsers.length)]

    await supabase.from("draws").insert([
      {
        month: currentMonth,
        winner_id: winnerUser
      }
    ])

    alert("Draw completed!")
    loadData()
  }

  const logout = async () => {
    await supabase.auth.signOut()
    router.push("/login")
  }

  if (loading) return <p className="p-10">Loading...</p>

  return (
    <div className="p-10 space-y-6">

      <h1 className="text-3xl font-bold">Dashboard</h1>

      {/* USER */}
      <div className="border p-6 rounded shadow">
        <p>Email: {user?.email}</p>
        <p>Name: {profile?.name}</p>
      </div>

      {/* ✅ CHARITY (FIXED IMAGE) */}
      <div className="border p-6 rounded shadow">
        <h2 className="font-bold">Selected Charity</h2>

        {charity ? (
          <div>
            <img
              src={charity?.image || "https://via.placeholder.com/300"}
              alt={charity?.name}
              className="w-60 h-40 object-cover rounded mt-2 border"
              onError={(e) =>
                (e.currentTarget.src =
                  "https://via.placeholder.com/300")
              }
            />
            <p className="mt-2 font-semibold">{charity?.name}</p>
          </div>
        ) : (
          <button
            onClick={() => router.push("/charities")}
            className="bg-green-600 text-white px-4 py-2 mt-2"
          >
            Choose Charity
          </button>
        )}
      </div>

      {/* SCORES */}
      <div className="border p-6 rounded shadow">
        <h2 className="font-bold">Last 5 Scores</h2>

        {scores.map((s) => (
          <div key={s.id}>
            {s.event_name} - {s.score} - ₹{s.donation}
          </div>
        ))}

        <p className="mt-3 font-bold">
          Total Donation: ₹{totalDonation}
        </p>
      </div>

      {/* WINNER */}
      <div className="border p-6 rounded shadow">
        <h2 className="font-bold">Monthly Winner</h2>

        {winner ? (
          <p>{winner.email}</p>
        ) : (
          <p>No draw yet</p>
        )}
      </div>

      {/* BUTTONS */}
      <div className="space-x-3">
        <button
          onClick={() => router.push("/submit-score")}
          className="bg-blue-600 text-white px-4 py-2"
        >
          Submit Score
        </button>

        {isAdmin && (
          <button
            onClick={runDraw}
            className="bg-purple-600 text-white px-4 py-2"
          >
            Run Draw
          </button>
        )}

        <button
          onClick={logout}
          className="bg-red-500 text-white px-4 py-2"
        >
          Logout
        </button>
      </div>

    </div>
  )
}