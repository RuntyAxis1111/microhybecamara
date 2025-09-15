import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface VacationRequestData {
  id: string;
  created_at: string;
  full_name: string;
  email: string;
  status_while_away: string;
  start_date: string;
  end_date: string;
  manager_email: string;
  manager_name: string | null;
  comments: string | null;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { record }: { record: VacationRequestData } = await req.json()
    
    // Webhook URLs
    const webhookUrls = [
      'https://runtyaxis.app.n8n.cloud/webhook-test/2d15c66b-a12b-48d9-8be4-1a4311606155',
      'https://runtyaxis.app.n8n.cloud/webhook/2d15c66b-a12b-48d9-8be4-1a4311606155'
    ]

    // Prepare webhook payload
    const webhookPayload = {
      event_type: 'vacation_request_submitted',
      timestamp: new Date().toISOString(),
      data: {
        id: record.id,
        full_name: record.full_name,
        email: record.email,
        status_while_away: record.status_while_away,
        start_date: record.start_date,
        end_date: record.end_date,
        manager_email: record.manager_email,
        manager_name: record.manager_name,
        comments: record.comments,
        created_at: record.created_at
      }
    }

    // Send to both webhooks
    const webhookPromises = webhookUrls.map(async (url) => {
      try {
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(webhookPayload)
        })
        
        return {
          url,
          status: response.status,
          success: response.ok,
          response_text: await response.text()
        }
      } catch (error) {
        return {
          url,
          status: 0,
          success: false,
          error: error.message
        }
      }
    })

    const webhookResults = await Promise.all(webhookPromises)
    
    console.log('Webhook results:', webhookResults)
    
    return new Response(
      JSON.stringify({
        success: true,
        message: 'Webhooks sent successfully',
        webhook_results: webhookResults
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      },
    )

  } catch (error) {
    console.error('Error in webhook function:', error)
    
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      },
    )
  }
})