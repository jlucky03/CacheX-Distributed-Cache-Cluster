#include <iostream>
#include <unordered_map>
#include <list>
#include <ctime>
#include <sstream>
#include <fstream>
#include <vector>
#include <algorithm>
#include <cstring>
#include <unistd.h>
#include <arpa/inet.h>
#include <netinet/in.h>

using namespace std;

class LRUCache {
    int cap;
    string logFile;

    list<pair<string, string>> dll;
    unordered_map<string, list<pair<string, string>>::iterator> mp;
    unordered_map<string, time_t> expiry;
    unordered_map<string, int> keyHits;

    long long hits = 0;
    long long misses = 0;
    long long evictions = 0;
    long long expiredKeys = 0;
    long long requests = 0;
    long long recoveredCommands = 0;

    bool isExpired(string key) {
        if (!expiry.count(key)) return false;

        if (time(0) > expiry[key]) {
            dll.erase(mp[key]);
            mp.erase(key);
            expiry.erase(key);
            expiredKeys++;
            return true;
        }
        return false;
    }

    void appendLog(string cmd) {
        ofstream out(logFile, ios::app);
        if (!out.is_open()) {
            cerr << "Failed to open WAL file: " << logFile << endl;
            return;
        }
        out << cmd << '\n';
        out.flush();
    }

    void setInternal(string key, string value, int ttl) {
        if (mp.count(key)) {
            dll.erase(mp[key]);
        } else if ((int)dll.size() == cap) {
            auto last = dll.back();
            mp.erase(last.first);
            expiry.erase(last.first);
            dll.pop_back();
        }

        dll.push_front({key, value});
        mp[key] = dll.begin();

        if (ttl > 0) expiry[key] = time(0) + ttl;
        else expiry.erase(key);
    }

    void delInternal(string key) {
        if (!mp.count(key)) return;
        dll.erase(mp[key]);
        mp.erase(key);
        expiry.erase(key);
    }

public:
    LRUCache(int capacity, int port) {
        cap = capacity;
        logFile = "node" + to_string(port) + ".log";
    }

    void recoverFromLog() {
        ifstream in(logFile);
        if (!in.is_open()) return;

        string line;
        while (getline(in, line)) {
            stringstream ss(line);
            string cmd;
            ss >> cmd;

            if (cmd == "SET") {
                string key, value;
                int ttl;
                ss >> key >> value >> ttl;
                setInternal(key, value, ttl);
                recoveredCommands++;
            } else if (cmd == "DEL") {
                string key;
                ss >> key;
                delInternal(key);
                recoveredCommands++;
            }
        }
        cout << "Recovered " << recoveredCommands << " commands from WAL\n";
    }

    void incRequests() {
        requests++;
    }

    string clear() {
        dll.clear();
        mp.clear();
        expiry.clear();
        keyHits.clear();

        hits = 0;
        misses = 0;
        evictions = 0;
        expiredKeys = 0;
        requests = 0;
        recoveredCommands = 0;

        ofstream out(logFile, ios::trunc);
        out.close();

        return "CLEARED";
    }

    string setKey(string key, string value, int ttl) {
        if (mp.count(key)) {
            dll.erase(mp[key]);
        } else if ((int)dll.size() == cap) {
            auto last = dll.back();
            mp.erase(last.first);
            expiry.erase(last.first);
            dll.pop_back();
            evictions++;
        }

        dll.push_front({key, value});
        mp[key] = dll.begin();

        if (ttl > 0) expiry[key] = time(0) + ttl;
        else expiry.erase(key);

        appendLog("SET " + key + " " + value + " " + to_string(ttl));
        return "OK";
    }

    string getKey(string key) {
        if (!mp.count(key) || isExpired(key)) {
            misses++;
            return "NOT_FOUND";
        }

        auto it = mp[key];
        string value = it->second;

        dll.erase(it);
        dll.push_front({key, value});
        mp[key] = dll.begin();

        hits++;
        keyHits[key]++;
        return value;
    }

    string delKey(string key) {
        if (!mp.count(key) || isExpired(key)) {
            misses++;
            return "NOT_FOUND";
        }

        dll.erase(mp[key]);
        mp.erase(key);
        expiry.erase(key);

        appendLog("DEL " + key);
        return "DELETED";
    }

    string stats() {
        return "keys=" + to_string(mp.size()) +
               " hits=" + to_string(hits) +
               " misses=" + to_string(misses) +
               " evictions=" + to_string(evictions) +
               " expired=" + to_string(expiredKeys) +
               " requests=" + to_string(requests) +
               " recovered=" + to_string(recoveredCommands);
    }

    string topKeys() {
        vector<pair<int, string>> v;
        for (auto &p : keyHits) {
            v.push_back({p.second, p.first});
        }

        sort(v.rbegin(), v.rend());

        string ans = "[";
        int lim = min(5, (int)v.size());

        for (int i = 0; i < lim; i++) {
            ans += "{\"key\":\"" + v[i].second + "\",\"hits\":" + to_string(v[i].first) + "}";
            if (i != lim - 1) ans += ",";
        }

        ans += "]";
        return ans;
    }

    string dumpKeys() {
        vector<string> keys;
        for (auto &p : dll) {
            keys.push_back(p.first);
        }

        string ans = "";
        for (string &key : keys) {
            if (!mp.count(key) || isExpired(key)) continue;
            string value = mp[key]->second;
            ans += "KEY " + key + " " + value + "\n";
        }

        ans += "END";
        return ans;
    }
};

string process(LRUCache &cache, string input) {
    stringstream ss(input);
    string cmd;
    ss >> cmd;

    if (cmd == "SET" || cmd == "GET" || cmd == "DEL") {
        cache.incRequests();
    }

    if (cmd == "CLEAR") return cache.clear();

    if (cmd == "SET") {
        string key, value;
        int ttl;
        ss >> key >> value >> ttl;
        return cache.setKey(key, value, ttl);
    }

    if (cmd == "GET") {
        string key;
        ss >> key;
        return cache.getKey(key);
    }

    if (cmd == "DEL") {
        string key;
        ss >> key;
        return cache.delKey(key);
    }

    if (cmd == "STATS") return cache.stats();
    if (cmd == "TOP_KEYS") return cache.topKeys();
    if (cmd == "DUMP_KEYS") return cache.dumpKeys();

    return "INVALID_COMMAND";
}

int main(int argc, char* argv[]) {
    int port = 5001;
    if (argc >= 2) {
        port = stoi(argv[1]);
    }

    LRUCache cache(100, port);
    cache.recoverFromLog();

    int serverSocket = socket(AF_INET, SOCK_STREAM, 0);

    int opt = 1;
    setsockopt(serverSocket, SOL_SOCKET, SO_REUSEADDR, &opt, sizeof(opt));

    sockaddr_in serverAddr{};
    serverAddr.sin_family = AF_INET;
    serverAddr.sin_addr.s_addr = INADDR_ANY;
    serverAddr.sin_port = htons(port);

    if (bind(serverSocket, (sockaddr*)&serverAddr, sizeof(serverAddr)) < 0) {
        cerr << "Failed to bind cache node on port " << port << endl;
        return 1;
    }
    listen(serverSocket, 20);

    cout << "Cache Server listening on port " << port << "...\n";

    while (true) {
        int clientSocket = accept(serverSocket, nullptr, nullptr);
        if (clientSocket < 0) continue;

        string inputBuffer = "";
        char tempBuffer[512];
        bool connectionClosed = false;

        while (true) {
            int bytes = recv(clientSocket, tempBuffer, sizeof(tempBuffer) - 1, 0);
            if (bytes <= 0) {
                connectionClosed = true;
                break;
            }
            tempBuffer[bytes] = '\0';
            inputBuffer += tempBuffer;
            if (!inputBuffer.empty()) break;
        }

        if (!connectionClosed && !inputBuffer.empty()) {
            string response = process(cache, inputBuffer);
            send(clientSocket, response.c_str(), response.size(), 0);
        }
        close(clientSocket);
    }

    close(serverSocket);
    return 0;
}