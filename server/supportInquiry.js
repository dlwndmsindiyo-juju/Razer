export async function saveSupportInquiry(body, firestore, serverTimestamp) {
    const { requestId, name, phone, message, consent } = body ?? {};
    if (typeof requestId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId) ||
        typeof name !== "string" || !name.trim() || name.length > 60 ||
        typeof phone !== "string" || !/^01[016789]-?[0-9]{3,4}-?[0-9]{4}$/.test(phone) ||
        typeof message !== "string" || !message.trim() || message.length > 1000 || consent !== true) {
        return 400;
    }

    try {
        await firestore().collection("supportInquiries").doc(requestId).create({
            name: name.trim(),
            phone: phone.replaceAll("-", ""),
            message: message.trim(),
            consent,
            status: "pending",
            createdAt: serverTimestamp(),
        });
        return 201;
    } catch (error) {
        // Retrying the same request after a lost response must not create a second inquiry.
        if (error?.code === 6) return 200;
        console.error("Support inquiry storage failed", error?.code ?? error?.name);
        return 503;
    }
}
