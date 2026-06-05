cmake_minimum_required(VERSION 3.10)

project(DistributedCacheCluster)

set(CMAKE_CXX_STANDARD 17)

add_executable(cache_node cache-node/main.cpp)