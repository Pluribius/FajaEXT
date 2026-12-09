'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';

const HERO_VIDEOS = [
    '/video/boat.mp4',
    '/video/drill.mp4',
    '/video/oilfield.mp4',
    '/video/deck.mp4',
];

interface PrivacyProps {
    content?: string;
}

export const Privacy: React.FC<PrivacyProps> = ({ content }) => {
    const [selectedVideo, setSelectedVideo] = useState<string | null>(null);
    const [isVideoReady, setIsVideoReady] = useState(false);
    const videoRef = useRef<HTMLVideoElement | null>(null);

    const disclosureText = content || 'Cargando divulgación...';

    useEffect(() => {
        const randomIndex = Math.floor(Math.random() * HERO_VIDEOS.length);
        setSelectedVideo(HERO_VIDEOS[randomIndex]);
    }, []);

    useEffect(() => {
        const video = videoRef.current;
        if (!video || !selectedVideo) return;

        if (video.readyState >= 2) {
            setIsVideoReady(true);
        }

        video.load();
        video.play().catch(() => {
            // Autoplay may be blocked by browser policy; fallback background remains visible
        });
    }, [selectedVideo]);

    return (
        <section className="relative w-full h-[88dvh] min-h-[440px] flex flex-col justify-end overflow-hidden bg-slate-950 pb-8 sm:pb-12">
            <div className="absolute inset-0 bg-[#08111b] z-0" />

            {selectedVideo && (
                <video
                    ref={videoRef}
                    autoPlay
                    loop
                    muted
                    playsInline
                    preload="auto"
                    onLoadedData={() => setIsVideoReady(true)}
                    onCanPlay={() => setIsVideoReady(true)}
                    className={`absolute inset-0 w-full h-full object-cover z-0 transition-opacity duration-1000 ${isVideoReady ? 'opacity-100' : 'opacity-0'
                        }`}
                >
                    <source src={selectedVideo} type="video/mp4" />
                    Tu navegador no soporta videos HTML5.
                </video>
            )}

            <div className="relative z-10 flex-1 flex items-center justify-center w-full px-4 sm:px-6">
                <div className="flex flex-col w-[90vw] max-w-5xl h-[85vh] sm:h-[80vh] bg-white/95 backdrop-blur-md rounded-xl shadow-2xl border border-gray-200 overflow-hidden">
                    <div className="flex-1 overflow-y-auto p-5 sm:p-8 md:p-10 text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                        {disclosureText}
                    </div>

                    <div className="p-4 border-t border-gray-200 bg-gray-50/90 flex justify-center">
                        <Link
                            href="/home"
                            className="px-6 py-2.5 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors cursor-pointer"
                        >
                            Regresar al Inicio.
                        </Link>
                    </div>
                </div>
            </div>
        </section>
    );
};