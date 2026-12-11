import {
	request,
	chat,
	parseObject,
	list,
	text,
	download,
	showError,
} from "./core.js";
import { align } from "./alignment.js";
const $ = (id) => document.getElementById(id),
	connect = document.querySelector("polli-connect");
let clip = null,
	clipName = "",
	recording = null,
	stream = null,
	tick = null,
	autoStop = null,
	clipUrl = "",
	ttsUrl = "",
	controller = null,
	report = null,
	attempts = [];
const passages = {
	en: {
		daily:
			"I noticed something new on my walk today. A small change can make an ordinary day interesting.",
		story:
			"The little boat waited by the river. When the wind changed, we set off together.",
		presentation:
			"Hello, my name is Alex. Today I would like to share one idea that helped me learn.",
	},
	vi: {
		daily:
			"Hôm nay tôi nhận ra một điều mới trên đường đi bộ. Một thay đổi nhỏ có thể làm ngày bình thường trở nên thú vị.",
		story:
			"Chiếc thuyền nhỏ đợi bên bờ sông. Khi gió đổi chiều, chúng tôi cùng nhau khởi hành.",
		presentation:
			"Xin chào, tôi là An. Hôm nay tôi muốn chia sẻ một ý tưởng đã giúp tôi học tốt hơn.",
	},
};
function choosePassage() {
	if ($("prompt").value !== "custom")
		$("target").value = passages[$("language").value][$("prompt").value];
}
$("prompt").onchange = choosePassage;
$("language").onchange = choosePassage;
$("target").oninput = () => {
	$("prompt").value = "custom";
};
function useClip(blob, name) {
	if (clipUrl) URL.revokeObjectURL(clipUrl);
	clip = blob;
	clipName = name;
	clipUrl = URL.createObjectURL(blob);
	$("playback").src = clipUrl;
	$("playback").hidden = false;
	$("filename").textContent = `${name} · ${(blob.size / 1024).toFixed(0)} KB`;
	$("status").textContent = "Clip ready. Listen back before you compare.";
}
function stop() {
	if (recording?.state === "recording") recording.stop();
	clearInterval(tick);
	clearTimeout(autoStop);
	stream?.getTracks().forEach((t) => t.stop());
	stream = null;
	$("ring").classList.remove("active");
	$("record").hidden = false;
	$("stop").hidden = true;
	$("record-label").textContent = "Ready for another try";
}
$("record").onclick = async () => {
	if (controller) return;
	try {
		if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder)
			throw new Error(
				"Recording is unavailable in this browser. Choose an audio file instead.",
			);
		stream = await navigator.mediaDevices.getUserMedia({ audio: true });
		const type = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm"].find(
			(t) => MediaRecorder.isTypeSupported(t),
		);
		recording = new MediaRecorder(stream, type ? { mimeType: type } : {});
		const chunks = [];
		recording.ondataavailable = (e) => {
			if (e.data.size) chunks.push(e.data);
		};
		recording.onstop = () => {
			const blob = new Blob(chunks, { type: recording.mimeType });
			useClip(
				blob,
				blob.type.includes("mp4") ? "practice.m4a" : "practice.webm",
			);
			for (const id of ["analyze", "reference", "file"]) $(id).disabled = false;
		};
		recording.start();
		for (const id of ["analyze", "reference", "file"]) $(id).disabled = true;
		let seconds = 0;
		$("timer").textContent = "0:00";
		$("record-label").textContent = "Recording. Maximum one minute.";
		$("ring").classList.add("active");
		$("record").hidden = true;
		$("stop").hidden = false;
		tick = setInterval(() => {
			$("timer").textContent = `0:${String(++seconds).padStart(2, "0")}`;
		}, 1000);
		autoStop = setTimeout(stop, 60_000);
	} catch (e) {
		stop();
		showError($("status"), e);
	}
};
$("stop").onclick = stop;
$("file").onchange = (e) => {
	const f = e.target.files[0];
	if (!f) return;
	if (
		!/\.(mp3|mp4|mpeg|mpga|m4a|wav|webm)$/i.test(f.name) ||
		!f.size ||
		f.size > 8 * 1024 * 1024
	) {
		$("status").textContent =
			"Choose a supported audio file under 8 MB (MP3, MP4/M4A, WAV or WebM).";
		return;
	}
	stop();
	useClip(f, f.name);
};
async function run(fn) {
	if (controller) return;
	controller = new AbortController();
	for (const id of ["analyze", "reference", "record"]) $(id).disabled = true;
	$("cancel").hidden = false;
	$("status").classList.remove("error");
	try {
		await fn(controller.signal);
	} catch (e) {
		$("status").classList.add("error");
		showError($("status"), e);
	} finally {
		controller = null;
		for (const id of ["analyze", "reference", "record"]) $(id).disabled = false;
		$("cancel").hidden = true;
	}
}
$("cancel").onclick = () => controller?.abort();
$("reference").onclick = () =>
	run(async (signal) => {
		const target = $("target").value.trim();
		if (!target) throw new Error("Add a practice passage first.");
		$("status").textContent = "Creating a reference reading…";
		const blob = await request("/v1/audio/speech", {
			key: connect.apiKey,
			signal,
			binary: true,
			body: {
				model: "openai/tts-1",
				input: target,
				voice: "nova",
				response_format: "mp3",
			},
		});
		if (ttsUrl) URL.revokeObjectURL(ttsUrl);
		ttsUrl = URL.createObjectURL(blob);
		$("reference-audio").src = ttsUrl;
		$("reference-audio").hidden = false;
		$("status").textContent = "Reference ready. Press play to listen.";
	});
$("analyze").onclick = () =>
	run(async (signal) => {
		stop();
		if (!clip) throw new Error("Record or choose a clip first.");
		const target = $("target").value.trim();
		if (!target) throw new Error("Add the passage you were reading.");
		$("status").textContent = "Transcribing your reading…";
		const form = new FormData();
		form.append("file", clip, clipName);
		form.append("model", "openai/whisper-large-v3");
		form.append("response_format", "verbose_json");
		form.append("language", $("language").value);
		const result = await request("/v1/audio/transcriptions", {
			key: connect.apiKey,
			body: form,
			signal,
		});
		const transcript = text(result.text, 5000);
		if (!transcript.trim())
			throw new Error(
				"No speech was recognised. Try a clearer or shorter recording.",
			);
		const comparison = align(target, transcript);
		report = {
			target,
			transcript,
			comparison,
			date: new Date().toISOString(),
			tips: [],
		};
		render();
		$("status").textContent =
			"Words compared. Preparing a focused practice tip…";
		try {
			const answer = await chat(
				connect.apiKey,
				"openai/gpt-5.4-nano",
				[
					{
						role: "user",
						content: `Help an adult practise a short reading in ${$("language").value === "vi" ? "Vietnamese" : "English"}. Target: ${target}\nTranscript: ${transcript}\nReturn JSON {tips:[three specific useful suggestions],nextLine:"a short next reading"}. You only have a transcript, not the audio: do not assess accent, pronunciation, pitch or vocal health. A transcription error is possible. Keep it encouraging and concise.`,
					},
				],
				{ signal, json: true, maxTokens: 500 },
			);
			const coaching = parseObject(answer);
			report.tips = list(coaching.tips, 3);
			report.nextLine = text(coaching.nextLine, 500);
			render();
			$("status").textContent = "Practice notes ready.";
		} catch (e) {
			$("status").textContent =
				`Word comparison is ready. Coaching was unavailable: ${e.message}`;
		}
		attempts.push({ score: comparison.score, date: report.date });
		$("history").textContent =
			attempts.length > 1
				? `This session’s word-match results: ${attempts.map((a) => `${a.score}%`).join(" · ")}`
				: "";
	});
function render() {
	$("empty").hidden = true;
	$("result").hidden = false;
	$("score").textContent = `${report.comparison.score}%`;
	$("counts").textContent =
		`${report.comparison.matched} of ${report.comparison.expected} expected words matched.`;
	$("transcript").textContent = report.transcript;
	$("alignment").replaceChildren();
	for (const item of report.comparison.items) {
		const el = document.createElement("span");
		el.className =
			item.type === "match"
				? "correct"
				: item.type === "missing"
					? "missed"
					: "extra";
		el.textContent =
			item.type === "replace"
				? `${item.expected} / ${item.heard}`
				: item.expected || `+ ${item.heard}`;
		el.title =
			item.type === "replace"
				? `Expected “${item.expected}”, heard “${item.heard}”`
				: item.type;
		$("alignment").append(el);
	}
	const coaching = $("coaching");
	coaching.replaceChildren();
	if (report.tips.length) {
		const ul = document.createElement("ul");
		for (const tip of report.tips) {
			const li = document.createElement("li");
			li.textContent = tip;
			ul.append(li);
		}
		coaching.append(ul);
	}
	if (report.nextLine) {
		const p = document.createElement("p");
		p.textContent = `Next line: ${report.nextLine}`;
		coaching.append(p);
	}
}
$("retry").onclick = () => {
	$("record").scrollIntoView({ block: "center", behavior: "smooth" });
	$("record").focus();
};
$("download").onclick = () =>
	report &&
	download("say-again-practice.json", JSON.stringify(report, null, 2));
window.addEventListener("pagehide", () => {
	stop();
	if (clipUrl) URL.revokeObjectURL(clipUrl);
	if (ttsUrl) URL.revokeObjectURL(ttsUrl);
});
