import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface VacationRequestData {
  full_name: string;
  email: string;
  status_while_away: string;
  start_date: string;
  end_date: string;
  manager_email: string;
  manager_name: string;
  comments?: string;
  webhook_urls?: string[];
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const requestData: VacationRequestData = await req.json()
    
    // Prepare webhook payload
    const webhookPayload = {
      event_type: 'vacation_request_submitted',
      timestamp: new Date().toISOString(),
      data: {
        full_name: requestData.full_name,
        email: requestData.email,
        status_while_away: requestData.status_while_away,
        start_date: requestData.start_date,
        end_date: requestData.end_date,
        manager_email: requestData.manager_email,
        manager_name: requestData.manager_name,
        comments: requestData.comments || null,
        created_at: new Date().toISOString()
      }
    }

    // Send to webhooks if URLs provided
    if (requestData.webhook_urls && requestData.webhook_urls.length > 0) {
      const webhookPromises = requestData.webhook_urls.map(async (url) => {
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
            success: response.ok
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
      
      return new Response(
        JSON.stringify({
          success: true,
          message: 'Vacation request notification processed',
          webhook_results: webhookResults
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200,
        },
      )
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Vacation request notification processed (no webhooks configured)'
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      },
    )

  } catch (error) {
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      },
    )
  }
})