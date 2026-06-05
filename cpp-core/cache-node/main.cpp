#include <iostream>
#include <unordered_map>
#include <list>
#include <ctime>
using namespace std;

class LRUCache {
    int cap;
    list<pair<string, string>> dll;

    unordered_map<string, list<pair<string, string>>::iterator> mp;
    unordered_map<string, time_t> expiry;

    bool isExpired(string key) {
        if (!expiry.count(key)) return false;

        if (time(0) > expiry[key]) {
            dll.erase(mp[key]);
            mp.erase(key);
            expiry.erase(key);
            return true;
        }

        return false;
    }

public:
    LRUCache(int capacity) {
        cap = capacity;
    }

    void setKey(string key, string value, int ttl) {
        if (mp.count(key)) {
            dll.erase(mp[key]);
        }
        else if (dll.size() == cap) {
            auto last = dll.back();
            mp.erase(last.first);
            expiry.erase(last.first);
            dll.pop_back();
        }

        dll.push_front({key, value});
        mp[key] = dll.begin();

        if (ttl > 0)
            expiry[key] = time(0) + ttl;
        else
            expiry.erase(key);

        cout << "OK\n";
    }

    void getKey(string key) {
        if (!mp.count(key) || isExpired(key)) {
            cout << "NOT_FOUND\n";
            return;
        }

        auto it = mp[key];
        string value = it->second;

        dll.erase(it);
        dll.push_front({key, value});
        mp[key] = dll.begin();

        cout << value << '\n';
    }

    void delKey(string key) {
        if (!mp.count(key) || isExpired(key)) {
            cout << "NOT_FOUND\n";
            return;
        }

        dll.erase(mp[key]);
        mp.erase(key);
        expiry.erase(key);

        cout << "DELETED\n";
    }

    void show() {
        for (auto &p : dll) {
            if (!isExpired(p.first))
                cout << p.first << ":" << p.second << " ";
        }
        cout << '\n';
    }
};

int main() {
    LRUCache cache(3);

    cout << "LRU + TTL Cache Node Started\n";
    cout << "Capacity = 3\n";
    cout << "Commands:\n";
    cout << "SET key value ttl\n";
    cout << "GET key\n";
    cout << "DEL key\n";
    cout << "SHOW\n";
    cout << "EXIT\n\n";

    while (true) {
        string cmd;
        cout << "> ";
        cin >> cmd;

        if (cmd == "EXIT") break;

        if (cmd == "SET") {
            string key, value;
            int ttl;
            cin >> key >> value >> ttl;
            cache.setKey(key, value, ttl);
        }
        else if (cmd == "GET") {
            string key;
            cin >> key;
            cache.getKey(key);
        }
        else if (cmd == "DEL") {
            string key;
            cin >> key;
            cache.delKey(key);
        }
        else if (cmd == "SHOW") {
            cache.show();
        }
        else {
            cout << "INVALID_COMMAND\n";
        }
    }

    return 0;
}