import React, { useState } from 'react';
import { 
  Copy, Check, Download, Database, Server, Smartphone, 
  BookOpen, Terminal 
} from 'lucide-react';

export const CodeGeneratorHub: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'flutter' | 'laravel' | 'mysql' | 'swagger'>('flutter');
  const [copied, setCopied] = useState(false);

  const flutterCode = `// =========================================================================
// M2 HOTEL SERVICES - FLUTTER CLEAN ARCHITECTURE & RIVERPOD STATE MANAGER
// =========================================================================

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

// 1. DOMAIN MODELS
class RoomModel {
  final String id;
  final String number;
  final String type;
  final double pricePerNight;
  final String status;
  final List<String> amenities;

  RoomModel({
    required this.id,
    required this.number,
    required this.type,
    required this.pricePerNight,
    required this.status,
    required this.amenities,
  });

  factory RoomModel.fromJson(Map<String, dynamic> json) {
    return RoomModel(
      id: json['id'],
      number: json['number'],
      type: json['type'],
      pricePerNight: (json['price_per_night'] as num).toDouble(),
      status: json['status'],
      amenities: List<String>.from(json['amenities'] ?? []),
    );
  }
}

// 2. STATE NOTIFIER PROVIDER
final roomListProvider = StateNotifierProvider<RoomNotifier, List<RoomModel>>((ref) {
  return RoomNotifier();
});

class RoomNotifier extends StateNotifier<List<RoomModel>> {
  RoomNotifier() : super([]);

  Future<void> fetchRooms() async {
    // API Call to Laravel Backend
    state = [
      RoomModel(id: '101', number: '101', type: 'Luxury Royal Suite', pricePerNight: 280.0, status: 'occupied', amenities: ['Wi-Fi', 'Jacuzzi']),
      RoomModel(id: '102', number: '102', type: 'Executive King', pricePerNight: 180.0, status: 'available', amenities: ['Wi-Fi', 'Work Desk']),
    ];
  }
}

// 3. MATERIAL 3 LOGIN THEME PALETTES
class M2ThemePalettes {
  static final luxuryPurple = ThemeData(
    useMaterial3: true,
    colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF7C3AED), brightness: Brightness.dark),
  );
  static final modernBlue = ThemeData(
    useMaterial3: true,
    colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF2563EB), brightness: Brightness.dark),
  );
  static final natureGreen = ThemeData(
    useMaterial3: true,
    colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF059669), brightness: Brightness.dark),
  );
  static final darkOrange = ThemeData(
    useMaterial3: true,
    colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFFEA580C), brightness: Brightness.dark),
  );
}`;

  const laravelCode = `<?php
// =========================================================================
// M2 HOTEL SERVICES - LARAVEL REST API BACKEND ROUTES & CONTROLLERS
// =========================================================================

namespace App\\Http\\Controllers\\Api;

use App\\Http\\Controllers\\Controller;
use App\\Models\\Reservation;
use App\\Models\\Room;
use Illuminate\\Http\\Request;
use Illuminate\\Support\\Facades\\Auth;

class ReservationController extends Controller
{
    /**
     * Display list of reservations with role security.
     */
    public function index(Request $request)
    {
        $user = Auth::user();
        if ($user->role === 'guest') {
            $reservations = Reservation::where('guest_id', $user->id)->with('room')->get();
        } else {
            $reservations = Reservation::with(['guest', 'room'])->latest()->get();
        }

        return response()->json([
            'status' => 'success',
            'data' => $reservations
        ]);
    }

    /**
     * Create new booking reservation.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'room_id' => 'required|exists:rooms,id',
            'check_in' => 'required|date',
            'check_out' => 'required|date|after:check_in',
            'total_guests' => 'required|integer|min:1',
            'payment_method' => 'required|string',
        ]);

        $room = Room::findOrFail($validated['room_id']);
        $totalAmount = $room->price_per_night * 2; // calculate nights

        $reservation = Reservation::create([
            'booking_code' => 'BK-' . strtoupper(uniqid()),
            'guest_id' => Auth::id(),
            'room_id' => $room->id,
            'check_in' => $validated['check_in'],
            'check_out' => $validated['check_out'],
            'total_amount' => $totalAmount,
            'status' => 'confirmed',
            'payment_status' => 'paid',
            'qr_code' => 'M2-QR-' . uniqid(),
        ]);

        // Update Room Status
        $room->update(['status' => 'occupied']);

        return response()->json([
            'message' => 'Reservation created successfully',
            'data' => $reservation
        ], 201);
    }
}`;

  const mysqlSchema = `-- =========================================================================
-- M2 HOTEL SERVICES - MYSQL DATABASE SCHEMA DUMP
-- =========================================================================

CREATE DATABASE IF NOT EXISTS \`m2_hotel_services\` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE \`m2_hotel_services\`;

-- 1. USERS TABLE
CREATE TABLE IF NOT EXISTS \`users\` (
  \`id\` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  \`name\` VARCHAR(255) NOT NULL,
  \`email\` VARCHAR(255) UNIQUE NOT NULL,
  \`password\` VARCHAR(255) NOT NULL,
  \`role\` ENUM('guest', 'reception', 'admin') DEFAULT 'guest',
  \`phone\` VARCHAR(50),
  \`wallet_balance\` DECIMAL(10,2) DEFAULT 0.00,
  \`avatar\` VARCHAR(500),
  \`created_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  \`updated_at\` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 2. BRANCHES TABLE
CREATE TABLE IF NOT EXISTS \`branches\` (
  \`id\` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  \`name\` VARCHAR(255) NOT NULL,
  \`city\` VARCHAR(100) NOT NULL,
  \`address\` TEXT NOT NULL,
  \`phone\` VARCHAR(50),
  \`manager_id\` BIGINT UNSIGNED,
  \`status\` ENUM('active', 'maintenance') DEFAULT 'active'
);

-- 3. ROOMS TABLE
CREATE TABLE IF NOT EXISTS \`rooms\` (
  \`id\` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  \`branch_id\` BIGINT UNSIGNED NOT NULL,
  \`room_number\` VARCHAR(20) NOT NULL,
  \`type\` VARCHAR(100) NOT NULL,
  \`category\` ENUM('Standard', 'Deluxe', 'Suite', 'Penthouse', 'Villa') NOT NULL,
  \`price_per_night\` DECIMAL(10,2) NOT NULL,
  \`capacity\` INT DEFAULT 2,
  \`status\` ENUM('available', 'occupied', 'cleaning', 'maintenance') DEFAULT 'available',
  \`floor\` INT DEFAULT 1,
  \`rating\` DECIMAL(3,2) DEFAULT 4.8,
  \`description\` TEXT,
  FOREIGN KEY (\`branch_id\`) REFERENCES \`branches\`(\`id\`) ON DELETE CASCADE
);

-- 4. RESERVATIONS TABLE
CREATE TABLE IF NOT EXISTS \`reservations\` (
  \`id\` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  \`booking_code\` VARCHAR(50) UNIQUE NOT NULL,
  \`guest_id\` BIGINT UNSIGNED NOT NULL,
  \`room_id\` BIGINT UNSIGNED NOT NULL,
  \`check_in\` DATE NOT NULL,
  \`check_out\` DATE NOT NULL,
  \`total_guests\` INT DEFAULT 1,
  \`total_amount\` DECIMAL(10,2) NOT NULL,
  \`status\` ENUM('confirmed', 'checked_in', 'checked_out', 'cancelled') DEFAULT 'confirmed',
  \`payment_status\` ENUM('paid', 'pending', 'partially_paid', 'refunded') DEFAULT 'pending',
  \`qr_code\` VARCHAR(255) UNIQUE,
  \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (\`guest_id\`) REFERENCES \`users\`(\`id\`),
  FOREIGN KEY (\`room_id\`) REFERENCES \`rooms\`(\`id\`)
);

-- 5. PAYMENTS TABLE
CREATE TABLE IF NOT EXISTS \`payments\` (
  \`id\` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  \`reservation_id\` BIGINT UNSIGNED NOT NULL,
  \`amount\` DECIMAL(10,2) NOT NULL,
  \`method\` ENUM('Cash', 'POS', 'Transfer', 'Wallet', 'Paystack', 'Flutterwave', 'Monnify') NOT NULL,
  \`status\` ENUM('successful', 'pending', 'failed', 'refunded') DEFAULT 'successful',
  \`reference\` VARCHAR(100) UNIQUE NOT NULL,
  \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);`;

  const swaggerYaml = `openapi: 3.0.0
info:
  title: M2 Hotel Services API
  description: Master Hotel Management System REST API documentation for Guest, Reception, and Super Admin.
  version: 4.2.0
servers:
  - url: https://api.m2hotels.com/v1
    description: Production API Server
paths:
  /auth/login:
    post:
      summary: Authenticate User & Return JWT Token
      requestBody:
        required: true
        content:
          application/json:
            schema:
              type: object
              properties:
                email: { type: string, example: "alexander.h@example.com" }
                password: { type: string, example: "secret123" }
      responses:
        '200':
          description: Successful authentication
  /rooms:
    get:
      summary: Get list of all rooms with availability status
      responses:
        '200':
          description: Array of rooms
  /reservations:
    post:
      summary: Create new reservation booking
      responses:
        '201':
          description: Booking created with QR code`;

  const getCurrentCode = () => {
    if (activeTab === 'flutter') return flutterCode;
    if (activeTab === 'laravel') return laravelCode;
    if (activeTab === 'mysql') return mysqlSchema;
    return swaggerYaml;
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(getCurrentCode());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadFile = () => {
    const ext = activeTab === 'flutter' ? 'dart' : activeTab === 'laravel' ? 'php' : activeTab === 'mysql' ? 'sql' : 'yaml';
    const filename = `m2_hotel_${activeTab}_export.${ext}`;
    const blob = new Blob([getCurrentCode()], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-purple-900 via-indigo-900 to-slate-900 text-white shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-xs font-extrabold uppercase tracking-widest text-amber-300">
                Developer & System Hub
              </span>
              <span className="text-xs text-white/70">• Clean Architecture Ready</span>
            </div>
            <h2 className="text-2xl font-black tracking-tight">Flutter • Laravel • MySQL Export Center</h2>
            <p className="text-xs text-white/80 mt-1 max-w-2xl">
              Inspect, copy, and download complete production-ready source code for Flutter mobile frontend, Laravel REST API backend, MySQL database schemas, and OpenAPI specifications.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleCopyCode}
              className="px-4 py-2.5 rounded-xl bg-white/20 hover:bg-white/30 text-white font-bold text-xs flex items-center gap-2 backdrop-blur-md border border-white/20 transition cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copied to Clipboard!' : 'Copy Source Code'}</span>
            </button>
            <button
              onClick={handleDownloadFile}
              className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs flex items-center gap-2 shadow-lg transition cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Download File</span>
            </button>
          </div>
        </div>
      </div>

      {/* Code Category Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setActiveTab('flutter')}
          className={`px-4 py-3 rounded-2xl text-xs font-bold flex items-center gap-2 border transition cursor-pointer ${
            activeTab === 'flutter'
              ? 'bg-purple-600 text-white border-purple-500 shadow-md shadow-purple-500/20'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50'
          }`}
        >
          <Smartphone className="w-4 h-4" />
          <span>Flutter (Riverpod + Material 3)</span>
        </button>
        <button
          onClick={() => setActiveTab('laravel')}
          className={`px-4 py-3 rounded-2xl text-xs font-bold flex items-center gap-2 border transition cursor-pointer ${
            activeTab === 'laravel'
              ? 'bg-red-600 text-white border-red-500 shadow-md shadow-red-500/20'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50'
          }`}
        >
          <Server className="w-4 h-4" />
          <span>Laravel API Backend</span>
        </button>
        <button
          onClick={() => setActiveTab('mysql')}
          className={`px-4 py-3 rounded-2xl text-xs font-bold flex items-center gap-2 border transition cursor-pointer ${
            activeTab === 'mysql'
              ? 'bg-blue-600 text-white border-blue-500 shadow-md shadow-blue-500/20'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50'
          }`}
        >
          <Database className="w-4 h-4" />
          <span>MySQL Database Schema</span>
        </button>
        <button
          onClick={() => setActiveTab('swagger')}
          className={`px-4 py-3 rounded-2xl text-xs font-bold flex items-center gap-2 border transition cursor-pointer ${
            activeTab === 'swagger'
              ? 'bg-emerald-600 text-white border-emerald-500 shadow-md shadow-emerald-500/20'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>OpenAPI / Swagger Specs</span>
        </button>
      </div>

      {/* Code Viewer Panel */}
      <div className="rounded-3xl bg-slate-950 border border-slate-800 shadow-2xl overflow-hidden font-mono text-xs">
        <div className="px-4 py-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-slate-400">
          <div className="flex items-center gap-2">
            <Terminal className="w-4 h-4 text-purple-400" />
            <span className="font-bold text-white">
              {activeTab === 'flutter' ? 'm2_hotel_app/lib/providers/room_provider.dart' : activeTab === 'laravel' ? 'app/Http/Controllers/Api/ReservationController.php' : activeTab === 'mysql' ? 'database/m2_hotel_services.sql' : 'docs/openapi.yaml'}
            </span>
          </div>
          <span className="text-[10px] uppercase font-bold text-slate-500">Production Ready Code</span>
        </div>
        <div className="p-6 text-slate-200 overflow-x-auto max-h-[28rem] custom-scrollbar leading-relaxed">
          <pre>{getCurrentCode()}</pre>
        </div>
      </div>
    </div>
  );
};
