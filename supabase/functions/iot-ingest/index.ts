import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey, X-IoT-Key",
};

interface IngestPayload {
  device_id: string;
  payload: Record<string, any>;
  timestamp?: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const body: IngestPayload = await req.json();

    if (!body.device_id || !body.payload) {
      return new Response(
        JSON.stringify({ error: "device_id and payload are required" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const { device_id, payload, timestamp } = body;

    const { data: device, error: deviceError } = await supabase
      .from("iot_devices")
      .select("device_id")
      .eq("device_id", device_id)
      .maybeSingle();

    if (deviceError) {
      console.error("Error checking device:", deviceError);
      return new Response(
        JSON.stringify({ error: "Database error checking device" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    if (!device) {
      return new Response(
        JSON.stringify({ error: "Device not found. Register device first." }),
        {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const receivedAt = timestamp || new Date().toISOString();

    const { error: logError } = await supabase
      .from("iot_logs")
      .insert([{
        device_id,
        payload,
        received_at: receivedAt,
      }]);

    if (logError) {
      console.error("Error inserting log:", logError);
      return new Response(
        JSON.stringify({ error: "Failed to insert log" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const { error: updateError } = await supabase
      .from("iot_devices")
      .update({
        status: "online",
        status_online: true,
        last_seen: receivedAt,
        last_ping: receivedAt,
      })
      .eq("device_id", device_id);

    if (updateError) {
      console.error("Error updating device status:", updateError);
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: "Data received and logged",
        device_id,
        received_at: receivedAt,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Error processing request:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error", details: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
