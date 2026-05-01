import { GoogleGenAI } from "@google/genai";

// Replace with your actual Gemini API key
const GEMINI_API_KEY = "AIzaSyAgCK7fH4kVdwjU2CftrNq6F9Nqw0nAvN0";
let ai;

try {
    ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
} catch (e) {
    console.warn("Failed to initialize Generative AI. Check API key.", e);
}

document.addEventListener('DOMContentLoaded', () => {

    // Check which page we are on
    const form = document.getElementById('complaint-form');
    const complaintsContainer = document.getElementById('complaints-container');

    // Function to get complaints from Local Storage
    const getComplaints = () => {
        const complaintsStr = localStorage.getItem('complaints');
        return complaintsStr ? JSON.parse(complaintsStr) : [];
    };

    // If on Add Complaint Page
    if (form) {
        const btnGenerateAI = document.getElementById('btn-generate-ai');
        const aiSection = document.getElementById('ai-section');
        const aiQuestionEl = document.getElementById('ai-question');
        const aiAnswerInput = document.getElementById('ai-answer');

        let generatedQuestion = "";

        if (btnGenerateAI) {
            btnGenerateAI.addEventListener('click', async () => {
                const complaintText = document.getElementById('complaint').value.trim();

                if (!complaintText) {
                    alert("Please describe your complaint first before generating a question.");
                    return;
                }

                if (!ai || GEMINI_API_KEY === "YOUR_API_KEY_HERE") {
                    alert("Please set your Gemini API Key in script.js to use this feature.");
                    return;
                }

                // Show loading state
                btnGenerateAI.disabled = true;
                btnGenerateAI.innerHTML = "Generating...";
                aiSection.classList.add('visible');
                aiQuestionEl.innerText = "Analyzing complaint to generate a relevant question...";

                try {
                    const prompt = `Based on the following complaint description, ask ONE short, specific follow-up question that would help clarify the issue or get necessary additional details. Do not include any introduction or extra text, just the question itself.\n\nComplaint: "${complaintText}"`;

                    const response = await ai.models.generateContent({
                        model: "gemini-3-flash-preview",
                        contents: prompt
                    });
                    generatedQuestion = response.text.trim();

                    aiQuestionEl.innerText = generatedQuestion;
                    btnGenerateAI.innerHTML = "✨ Question Generated";

                } catch (error) {
                    console.error("Error generating AI question:", error);
                    aiQuestionEl.innerText = "Sorry, failed to generate a question. You can submit without it.";
                    btnGenerateAI.disabled = false;
                    btnGenerateAI.innerHTML = "✨ Try Again";
                }
            });
        }

        form.addEventListener('submit', function (e) {
            e.preventDefault();

            // Gather form data
            const newComplaint = {
                id: Date.now().toString(),
                name: document.getElementById('name').value.trim(),
                fatherName: document.getElementById('fatherName').value.trim(),
                city: document.getElementById('city').value.trim(),
                mobile: document.getElementById('mobile').value.trim(),
                complaintText: document.getElementById('complaint').value.trim(),
                aiQuestion: generatedQuestion,
                aiAnswer: aiAnswerInput ? aiAnswerInput.value.trim() : "",
                date: new Date().toLocaleDateString('en-US', {
                    year: 'numeric', month: 'short', day: 'numeric'
                })
            };

            // Save to Local Storage
            const complaints = getComplaints();
            complaints.push(newComplaint);
            localStorage.setItem('complaints', JSON.stringify(complaints));

            // Show Toast Notification
            const toast = document.getElementById('toast');
            toast.classList.add('show');

            // Reset form
            form.reset();

            // Hide toast and redirect
            setTimeout(() => {
                toast.classList.remove('show');
                window.location.href = 'index.html';
            }, 2000);
        });
    }

    // If on Home Page
    if (complaintsContainer) {
        const complaints = getComplaints();

        if (complaints.length === 0) {
            complaintsContainer.innerHTML = `
                <div class="no-complaints">
                    <p>No complaints registered yet. You're all caught up!</p>
                </div>
            `;
            return;
        }

        // Render complaints (newest first)
        complaints.reverse().forEach((complaint, index) => {
            const card = document.createElement('div');
            card.className = 'complaint-card';
            // Stagger animation slightly
            card.style.animationDelay = `${index * 0.1}s`;

            let aiInteractionHtml = "";
            if (complaint.aiQuestion && complaint.aiAnswer) {
                aiInteractionHtml = `
                    <div class="mt-3 p-3" style="background: rgba(79, 70, 229, 0.05); border-left: 3px solid var(--primary); border-radius: 4px;">
                        <p style="font-size: 0.85rem; color: var(--primary); font-weight: 600; margin-bottom: 0.3rem;">AI Follow-up Question:</p>
                        <p style="font-size: 0.9rem; font-style: italic; margin-bottom: 0.8rem;">"${complaint.aiQuestion}"</p>
                        <p style="font-size: 0.85rem; color: #10B981; font-weight: 600; margin-bottom: 0.3rem;">User's Answer:</p>
                        <p style="font-size: 0.9rem; color: var(--text-main);">${complaint.aiAnswer}</p>
                    </div>
                `;
            }

            card.innerHTML = `
                <div class="card-header">
                    <h3>Ticket #${complaint.id.slice(-5)}</h3>
                    <span class="card-date">${complaint.date}</span>
                </div>
                <div class="card-details">
                    <p><span>Name:</span> ${complaint.name} (S/O ${complaint.fatherName})</p>
                    <p><span>Location:</span> ${complaint.city}</p>
                    <p><span>Contact:</span> ${complaint.mobile}</p>
                </div>
                <div class="card-desc">
                    ${complaint.complaintText}
                </div>
                ${aiInteractionHtml}
            `;

            complaintsContainer.appendChild(card);
        });
    }
});
