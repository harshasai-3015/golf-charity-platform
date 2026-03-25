"use client"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"
import { useRouter } from "next/navigation"

export default function Charities() {
  const router = useRouter()

  const [charities, setCharities] = useState<any[]>([])
  const [user, setUser] = useState<any>(null)

  useEffect(() => {
    fetchUser()
    fetchCharities()
  }, [])

  const fetchUser = async () => {
    const { data } = await supabase.auth.getUser()

    if (!data.user) {
      router.push("/login")
      return
    }

    setUser(data.user)
  }

  const fetchCharities = async () => {
    const { data, error } = await supabase
      .from("charities")
      .select("*")

    if (error) {
      console.log(error)
    } else {
      setCharities(data)
    }
  }

  const selectCharity = async (charityId: string) => {
    await supabase
      .from("profiles")
      .update({ charity_id: charityId })
      .eq("id", user.id)

    alert("Charity selected!")
    router.push("/")
  }

  return (
    <div className="p-10">

      <h1 className="text-3xl font-bold mb-6">
        Choose a Charity
      </h1>

      <div className="grid grid-cols-3 gap-6">

        {charities.map((charity) => (
          <div key={charity.id} className="border p-4 rounded">

            <img
            src={charity.image}
            alt={charity.name}
            className="w-full h-40 object-cover rounded"
            onError={(e) => {
            e.currentTarget.src = "https://via.placeholder.com/300"
            }}
            />

            <h2 className="text-xl font-semibold mt-3">
              {charity.name}
            </h2>

            <p className="mt-2">
              {charity.description}
            </p>

            <p className="mt-2 text-sm text-gray-500">
              Event: {charity.events}
            </p>

            <button
              onClick={() => selectCharity(charity.id)}
              className="mt-4 bg-green-600 text-white px-4 py-2"
            >
              Select Charity
            </button>

          </div>
        ))}

      </div>

    </div>
  )
}