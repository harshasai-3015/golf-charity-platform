"use client"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"
import { useRouter } from "next/navigation"

export default function SubmitScore() {
  const router = useRouter()

  const [eventName, setEventName] = useState("")
  const [score, setScore] = useState("")
  const [donation, setDonation] = useState("")
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    loadUser()
  }, [])

  const loadUser = async () => {
    const { data, error } = await supabase.auth.getUser()

    if (error || !data.user) {
      router.push("/login")
      return
    }

    setUser(data.user)

    const { data: profileData } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", data.user.id)
      .single()

    setProfile(profileData)
  }

  const submitScore = async () => {
  if (!eventName || !score || !donation) {
    alert("Please fill all fields")
    return
  }

  if (!profile?.charity_id) {
    alert("Please select a charity first")
    router.push("/charities")
    return
  }

  setLoading(true)

  // ⭐ STEP 2 (PUT HERE)
  // SAVE DONATION (THIS NEVER GETS DELETED)
  await supabase
    .from("donations")
    .insert([
      {
        user_id: user.id,
        amount: Number(donation)
      }
    ])

  // ⭐ GET EXISTING SCORES
  const { data: existingScores } = await supabase
    .from("scores")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })

  // ⭐ DELETE EXTRA SCORES (KEEP ONLY 4 BEFORE INSERT)
  if (existingScores && existingScores.length >= 5) {
    const scoresToDelete = existingScores.slice(4)

    for (let item of scoresToDelete) {
      await supabase
        .from("scores")
        .delete()
        .eq("id", item.id)
    }
  }

  // ⭐ INSERT NEW SCORE
  const { error } = await supabase
    .from("scores")
    .insert([
      {
        user_id: user.id,
        charity_id: profile.charity_id,
        event_name: eventName,
        score: Number(score),
        donation: Number(donation)
      }
    ])

  setLoading(false)

  if (error) {
    alert(error.message)
    return
  }

  alert("Score submitted successfully!")

  router.push("/")
}

  return (
    <div className="p-10 space-y-6">

      <h1 className="text-3xl font-bold">
        Submit Golf Score
      </h1>

      <div className="w-96 space-y-4 border p-6 rounded shadow">

        <input
          className="w-full border p-2"
          placeholder="Event Name"
          value={eventName}
          onChange={(e) => setEventName(e.target.value)}
        />

        <input
          type="number"
          className="w-full border p-2"
          placeholder="Golf Score (1-45)"
          value={score}
          onChange={(e) => setScore(e.target.value)}
        />

        <input
          type="number"
          className="w-full border p-2"
          placeholder="Donation Amount"
          value={donation}
          onChange={(e) => setDonation(e.target.value)}
        />

        <button
          onClick={submitScore}
          disabled={loading}
          className={`w-full text-white px-4 py-2 ${
            loading ? "bg-gray-400" : "bg-green-600"
          }`}
        >
          {loading ? "Submitting..." : "Submit Score"}
        </button>

      </div>

      <button
        onClick={() => router.push("/")}
        className="bg-black text-white px-4 py-2"
      >
        Back to Dashboard
      </button>

    </div>
  )
}