import { createClient } from "@supabase/supabase-js";

// CORS configuration
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-api-version",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// Custom error
class HttpError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

Deno.serve(async (req: Request) => {

  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      status: 200,
      headers: corsHeaders,
    });
  }

  if (req.method !== "POST") {
    return new Response(
      JSON.stringify({
        success: false,
        message: "Method not allowed.",
      }),
      {
        status: 405,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }

  try {

    // STEP 1: Get Supabase environment variables

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !anonKey || !serviceKey) {
      throw new HttpError(
        "Supabase configuration is missing.",
        500
      );
    }

    // STEP 2: Verify logged-in user

    const authHeader = req.headers.get("Authorization");

    if (!authHeader) {
      throw new HttpError(
        "Please login first.",
        401
      );
    }

    const authClient = createClient(
      supabaseUrl,
      anonKey,
      {
        global: {
          headers: {
            Authorization: authHeader,
          },
        },
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );

    const {
      data: { user },
      error: authError,
    } = await authClient.auth.getUser();

    if (authError || !user) {
      throw new HttpError(
        "Invalid session. Please login again.",
        401
      );
    }

    // STEP 3: Create admin client

    const supabase = createClient(
      supabaseUrl,
      serviceKey,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    );

    // STEP 4: Read submitted form data

    const formData = await req.formData();

    const full_name = formData.get("full_name")?.toString().trim();
    const email = formData.get("email")?.toString().trim();
    const phone = formData.get("phone")?.toString().trim();
    const university = formData.get("university")?.toString().trim();
    const degree = formData.get("degree")?.toString().trim();

    const resume = formData.get("resume");

    // STEP 5: Validate form fields

    if (
      !full_name ||
      !email ||
      !phone ||
      !university ||
      !degree ||
      !(resume instanceof File)
    ) {
      throw new HttpError(
        "Please complete all required fields.",
        400
      );
    }

    // STEP 6: Verify email

    const cleanEmail = email.toLowerCase();

    if (
      cleanEmail !== user.email?.trim().toLowerCase()
    ) {
      throw new HttpError(
        "Application email must match your logged-in email.",
        403
      );
    }

    // STEP 7: Validate resume

    const isPdfName = resume.name.toLowerCase().endsWith(".pdf");

    const isPdfType =
      !resume.type || resume.type === "application/pdf";

    if (!isPdfName || !isPdfType) {
      throw new HttpError(
        "Only PDF resumes are allowed.",
        400
      );
    }

    if (resume.size === 0 || resume.size > 5 * 1024 * 1024) {
      throw new HttpError(
        "Resume must be between 1 byte and 5MB.",
        400
      );
    }

    // STEP 8: Find existing applicant

    const {
      data: existingApplicant,
      error: findError,
    } = await supabase
      .from("applicants")
      .select("*")
      .eq("email", cleanEmail)
      .maybeSingle();

    if (findError) {
      throw findError;
    }

    let applicant: { id: string };

    let previousStatus: string | null = null;

    // STEP 9: Update or insert applicant

    if (existingApplicant) {

      if (
        existingApplicant.user_id &&
        existingApplicant.user_id !== user.id
      ) {
        throw new HttpError(
          "This email belongs to another account.",
          403
        );
      }

      previousStatus =
        existingApplicant.application_status;

      const {
        data,
        error,
      } = await supabase
        .from("applicants")
        .update({
          user_id: user.id,
          full_name,
          email: cleanEmail,
          phone,
          university,
          degree,
          application_status: "Pending",
        })
        .eq("id", existingApplicant.id)
        .select()
        .single();

      if (error) {
        throw error;
      }

      applicant = data;

    } else {

      const {
        data,
        error,
      } = await supabase
        .from("applicants")
        .insert({
          user_id: user.id,
          full_name,
          email: cleanEmail,
          phone,
          university,
          degree,
          application_status: "Pending",
        })
        .select()
        .single();

      if (error) {
        throw error;
      }

      applicant = data;
    }

    // STEP 10: Upload resume to Supabase Storage

    const filePath = `${user.id}/${applicant.id}.pdf`;

    const {
      error: uploadError,
    } = await supabase.storage
      .from("resumes")
      .upload(filePath, resume, {
        contentType: "application/pdf",
        upsert: true,
      });

    if (uploadError) {
      throw uploadError;
    }

    // STEP 11: Generate resume URL

    const {
      data: urlData,
    } = supabase.storage
      .from("resumes")
      .getPublicUrl(filePath);

    // STEP 12: Update applicant resume URL

    const {
      error: updateError,
    } = await supabase
      .from("applicants")
      .update({
        resume_url: urlData.publicUrl,
      })
      .eq("id", applicant.id);

    if (updateError) {
      throw updateError;
    }

    // STEP 13: Check existing resume record

    const {
      data: existingResume,
      error: resumeFindError,
    } = await supabase
      .from("resumes")
      .select("id")
      .eq("applicant_id", applicant.id)
      .maybeSingle();

    if (resumeFindError) {
      throw resumeFindError;
    }

    // STEP 14: Update or insert resume record

    if (existingResume) {

      const {
        error,
      } = await supabase
        .from("resumes")
        .update({
          file_name: resume.name,
          storage_path: filePath,
        })
        .eq("id", existingResume.id);

      if (error) {
        throw error;
      }

    } else {

      const {
        error,
      } = await supabase
        .from("resumes")
        .insert({
          applicant_id: applicant.id,
          file_name: resume.name,
          storage_path: filePath,
        });

      if (error) {
        throw error;
      }
    }

    // STEP 15: Record status change

    if (
      existingApplicant &&
      previousStatus !== "Pending"
    ) {

      const {
        error: logError,
      } = await supabase
        .from("status_logs")
        .insert({
          applicant_id: applicant.id,
          previous_status: previousStatus,
          new_status: "Pending",
          changed_by: user.id,
        });

      if (logError) {
        throw logError;
      }
    }

    // STEP 16: Success response

    return new Response(
      JSON.stringify({
        success: true,
        message: "Application submitted successfully!",
        applicant_id: applicant.id,
      }),
      {
        status: 200,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );

  } catch (error) {

    console.error("Application Error:", error);

    const status =
      error instanceof HttpError
        ? error.status
        : 500;

    const errorMessage =
      error instanceof Error
        ? error.message
        : "An unexpected error occurred.";

    return new Response(
      JSON.stringify({
        success: false,
        message: errorMessage,
      }),
      {
        status,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
        },
      }
    );
  }
});